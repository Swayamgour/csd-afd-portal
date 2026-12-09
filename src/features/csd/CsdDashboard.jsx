import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  FileText,
  CreditCard,
  ShieldAlert,
  RefreshCw,
  Eye,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import {
  ChartPanel,
  DonutChart,
  TrendChart,
  RankedBars,
  ColumnChart,
  STATUS_COLORS,
  CHART_COLORS,
  compactINR,
  groupTotals,
  lastMonths,
  monthKey,
} from '../../components/common/Charts.jsx';
import { STATUS_LABELS, upper } from '../../utils/demandStatus.js';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetAdminSummaryQuery } from '../../redux/api/adminApi.js';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { useGetTicketsQuery } from '../../redux/api/ticketApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdDashboard() {
  const { isHindi, locale } = useTranslation();
  const navigate = useNavigate();

  const {
    data: summaryData,
    isLoading: loadingSummary,
    isFetching: fetchingSummary,
    refetch: refetchSummary,
  } = useGetAdminSummaryQuery();

  const {
    data: demandsData,
    isLoading: loadingDemands,
    refetch: refetchDemands,
  } = useGetDemandsQuery();

  const {
    data: ticketsData,
    isLoading: loadingTickets,
    refetch: refetchTickets,
  } = useGetTicketsQuery({ status: 'ESCALATED' });

  const summary = summaryData || {};
  const demands = Array.isArray(demandsData?.items)
    ? demandsData.items
    : Array.isArray(demandsData)
      ? demandsData
      : [];

  const escalatedTickets = Array.isArray(ticketsData)
    ? ticketsData
    : Array.isArray(ticketsData?.items)
      ? ticketsData.items
      : [];

  const loading = loadingSummary || loadingDemands || loadingTickets;

  /* ---------------- Chart data (all derived from live API data) ---------------- */
  const charts = useMemo(() => {
    const amountOf = (d) => Number(d.totalAmount) || 0;
    const prettify = (st) => STATUS_LABELS[upper(st)] || String(st || 'Unknown').replace(/_/g, ' ');

    const STATUS_TONE = {
      CREATED: STATUS_COLORS.info,
      APPROVED: STATUS_COLORS.brand,
      PAYMENT_PENDING: STATUS_COLORS.warning,
      PROCESSING: '#8b5cf6',
      SUPPLY_ORDER_ISSUED: STATUS_COLORS.success,
      COMPLETED: '#0b7a45',
      REJECTED: STATUS_COLORS.danger,
      CANCELLED: '#b42318',
      EXPIRED: STATUS_COLORS.neutral,
      REFUNDED: '#b8861f',
    };

    // 1. status mix
    const statusRows = groupTotals(demands, (d) => upper(d.status) || 'UNKNOWN');
    const statusData = statusRows.map((r, i) => ({
      label: prettify(r.label),
      value: r.value,
      color: STATUS_TONE[r.label] || CHART_COLORS[i % CHART_COLORS.length],
    }));

    // 2. payment mix
    const payRows = groupTotals(demands, (d) => upper(d.paymentStatus) || 'UNPAID');
    const PAY_TONE = { PAID: STATUS_COLORS.success, UNPAID: STATUS_COLORS.warning, PENDING_VERIFICATION: STATUS_COLORS.info, FAILED: STATUS_COLORS.danger, REFUNDED: '#b8861f' };
    const payData = payRows.map((r, i) => ({
      label: r.label.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()),
      value: r.value,
      color: PAY_TONE[r.label] || CHART_COLORS[i % CHART_COLORS.length],
    }));

    // 3. 6-month inflow trend
    const months = lastMonths(6);
    const raised = months.map(() => 0);
    const sanctioned = months.map(() => 0);
    const value = months.map(() => 0);
    demands.forEach((d) => {
      const idx = months.findIndex((m) => m.key === monthKey(d.createdAt));
      if (idx < 0) return;
      raised[idx] += 1;
      value[idx] += amountOf(d);
      if (['APPROVED', 'SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(upper(d.status))) sanctioned[idx] += 1;
    });

    // 4. top depots by indent value
    const depotRows = groupTotals(demands, (d) => d.depotId?.name, amountOf).slice(0, 6);

    // 5. top products by indent count
    const productRows = groupTotals(demands, (d) => d.productSnapshot?.name || d.productId?.name).slice(0, 5);

    // 6. network coverage
    const network = [
      { label: isHindi ? 'उत्पाद' : 'Products', active: summary.activeProducts, total: summary.totalProducts },
      { label: isHindi ? 'डीलर' : 'Dealers', active: summary.activeDealers, total: summary.totalDealers },
      { label: isHindi ? 'URC कैंटीन' : 'URC Canteens', active: summary.activeUrcs, total: summary.totalUrcs },
      { label: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depots', active: summary.activeDepots, total: summary.totalDepots },
      { label: isHindi ? 'OEM भागीदार' : 'OEM Partners', active: summary.activeOems, total: summary.totalOems },
    ].map((n, i) => ({
      label: n.label,
      value: Number(n.total) || 0,
      displayValue: isHindi ? `${Number(n.active) || 0} सक्रिय / ${Number(n.total) || 0}` : `${Number(n.active) || 0} active / ${Number(n.total) || 0}`,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

    // 7. beneficiary verification
    const verified = Number(summary.verifiedBeneficiaries) || 0;
    const pending = Number(summary.pendingBeneficiaryVerification) || 0;
    const beneficiaryData = [
      { label: isHindi ? 'सत्यापित' : 'Verified', value: verified, color: STATUS_COLORS.success },
      { label: isHindi ? 'अनुमोदन लंबित' : 'Pending approval', value: pending, color: STATUS_COLORS.warning },
    ];

    const totalValue = demands.reduce((a, d) => a + amountOf(d), 0);

    return { statusData, payData, months, raised, sanctioned, value, depotRows, productRows, network, beneficiaryData, totalValue };
  }, [demands, summary, isHindi]);

  const handleRefresh = async () => {
    await Promise.all([refetchSummary(), refetchDemands(), refetchTickets()]);
  };

  const demandColumns = [
    {
      header: isHindi ? 'मांग आईडी' : 'Demand ID',
      accessor: 'demandNo',
      render: (row) => <span className="font-semibold text-brand">{row.demandNo || row._id}</span>,
    },
    {
      header: isHindi ? 'आवेदक' : 'Applicant',
      accessor: 'beneficiaryId',
      render: (row) => (
        <div>
          <span className="font-semibold block">{row.beneficiaryId?.fullName || (isHindi ? 'आवेदक' : 'Applicant')}</span>
          <span className="micro muted">{row.beneficiaryId?.serviceNumber || ''}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'उत्पाद / वाहन' : 'Item / Vehicle',
      accessor: 'productSnapshot',
      render: (row) => row.productSnapshot?.name || row.productId?.name || (isHindi ? 'AFD उत्पाद' : 'AFD Product'),
    },
    {
      header: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot',
      accessor: 'depotId',
      render: (row) => row.depotId?.name || (isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot'),
    },
    {
      header: isHindi ? 'स्वीकृति मूल्य' : 'Sanction Value',
      accessor: 'totalAmount',
      render: (row) => `₹ ${(row.totalAmount || 0).toLocaleString(locale)}`,
    },
    { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: isHindi ? 'समीक्षा' : 'Review',
      accessor: '_id',
      render: (row) => (
        <Link to={`/csd/demands/${row._id || row.id}`} className="btn sm out">
          <Eye size={14} /> {isHindi ? 'देखें' : 'View'}
        </Link>
      ),
    },
  ];

  return (
    <div className="dashboard-page csd-dashboard-page">
      <PageHeader
        title={isHindi ? 'सीएसडी मुख्यालय प्रशासन डैशबोर्ड' : 'CSD HO Admin Dashboard'}
        subtitle={isHindi ? 'राष्ट्रीय खरीद निगरानी, नीति प्रवर्तन, डिपो स्वीकृतियां और संस्थागत डीलर शासन।' : 'National procurement oversight, policy enforcement, depot sanctions, and institutional dealer governance.'}
        actions={
          <div className="row gap-1">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={fetchingSummary}
              onClick={handleRefresh}
            >
              {isHindi ? 'रीयल-टाइम सिंक' : 'Sync Real-Time'}
            </Button>
            <Link to="/csd/reports" className="btn btn-primary">
              {isHindi ? 'राष्ट्रीय MIS रिपोर्ट बनाएं' : 'Generate National MIS Report'}
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.csd} />

      {/* Top Oversight KPIs */}
      <div className="kpi-grid">
        <StatCard
          title={isHindi ? 'कुल पंजीकृत लाभार्थी' : 'Total Registered Beneficiaries'}
          value={(summary.totalBeneficiaries ?? 0).toLocaleString(locale)}
          subtext={isHindi ? 'सशस्त्र बल एवं पूर्व सैनिक' : 'Armed Forces & Veterans'}
          icon={Users}
          trend={{ value: isHindi ? `${summary.pendingBeneficiaryVerification ?? 0} अनुमोदन लंबित` : `${summary.pendingBeneficiaryVerification ?? 0} Pending Approval`, isUp: true }}
          variant="primary"
          onClick={() => navigate('/csd/beneficiaries')}
        />
        <StatCard
          title={isHindi ? 'पाइपलाइन में AFD मांगें' : 'AFD Demands In Pipeline'}
          value={summary.totalDemands ?? demands.length}
          subtext={isHindi ? `सक्रिय डिपो: ${summary.activeDepots ?? 0}` : `Active Depots: ${summary.activeDepots ?? 0}`}
          icon={FileText}
          variant="default"
          onClick={() => navigate('/csd/demands')}
        />
        <StatCard
          title={isHindi ? 'कोषागार संग्रह' : 'Treasury Collections'}
          value={isHindi ? `₹ ${((summary.totalRevenue || 0) / 10000000).toFixed(2)} करोड़` : `₹ ${((summary.totalRevenue || 0) / 10000000).toFixed(2)} Cr`}
          subtext={isHindi ? 'समायोजित संग्रह' : 'Reconciled Collections'}
          icon={CreditCard}
          trend={{ value: isHindi ? '100% मिलान' : '100% matched', isUp: true }}
          variant="success"
          onClick={() => navigate('/csd/payments')}
        />
        <StatCard
          title={isHindi ? 'उच्चीकृत शिकायतें' : 'Escalated Grievances'}
          value={isHindi ? `${escalatedTickets.length} मामले` : `${escalatedTickets.length} Cases`}
          subtext={isHindi ? 'मुख्यालय हस्तक्षेप आवश्यक' : 'Requiring HQ Intervention'}
          icon={ShieldAlert}
          variant={escalatedTickets.length > 0 ? 'danger' : 'default'}
          onClick={() => navigate('/csd/support')}
        />
      </div>

      {/* ---------------- Charts: demand flow ---------------- */}
      <h2 className="dash-section-title">{isHindi ? 'मांग अवलोकन' : 'Demand Overview'}</h2>
      <div className="dash-grid cols-2-1">
        <ChartPanel
          title={isHindi ? 'मांग आवक प्रवृत्ति' : 'Demand Inflow Trend'}
          subtitle={isHindi ? 'पिछले 6 महीनों में उठाई गई बनाम स्वीकृत मांगें' : 'Indents raised vs. sanctioned over the last 6 months'}
          footer={
            <>
              <span>{isHindi ? 'कुल मांग मूल्य:' : 'Total indent value:'} <b>{compactINR(charts.totalValue)}</b></span>
              <Link to="/csd/demands" className="link font-semibold">{isHindi ? 'सभी मांगें खोलें' : 'Open all demands'}</Link>
            </>
          }
        >
          <TrendChart
            labels={charts.months.map((m) => m.label)}
            series={[
              { name: isHindi ? 'उठाई गई मांगें' : 'Demands raised', values: charts.raised, color: '#1a3f8f' },
              { name: isHindi ? 'स्वीकृत / जारी' : 'Sanctioned / issued', values: charts.sanctioned, color: '#0f9d58' },
            ]}
            emptyMessage={isHindi ? 'पिछले 6 महीनों में कोई मांग नहीं उठाई गई' : 'No demands raised in the last 6 months'}
          />
        </ChartPanel>

        <ChartPanel title={isHindi ? 'मांग स्थिति मिश्रण' : 'Demand Status Mix'} subtitle={isHindi ? 'पाइपलाइन में प्रत्येक मांग का वर्तमान चरण' : 'Current stage of every indent in the pipeline'}>
          <DonutChart
            data={charts.statusData}
            centerLabel={isHindi ? 'कुल मांगें' : 'Total demands'}
            centerValue={demands.length || summary.totalDemands || 0}
            emptyMessage={isHindi ? 'पाइपलाइन में अभी तक कोई मांग नहीं' : 'No demands in the pipeline yet'}
            onSliceClick={() => navigate('/csd/demands')}
          />
        </ChartPanel>
      </div>

      {/* ---------------- Charts: money, people, network ---------------- */}
      <h2 className="dash-section-title">{isHindi ? 'संग्रह, लाभार्थी और नेटवर्क' : 'Collections, Beneficiaries & Network'}</h2>
      <div className="dash-grid cols-3">
        <ChartPanel title={isHindi ? 'भुगतान स्थिति' : 'Payment Status'} subtitle={isHindi ? 'सभी मांगों की निपटान स्थिति' : 'Settlement position of all indents'}>
          <DonutChart data={charts.payData} centerLabel={isHindi ? 'मांगें' : 'Indents'} emptyMessage={isHindi ? 'अभी तक कोई भुगतान डेटा नहीं' : 'No payment data yet'} />
        </ChartPanel>

        <ChartPanel
          title={isHindi ? 'लाभार्थी सत्यापन' : 'Beneficiary Verification'}
          subtitle={isHindi ? 'पंजीकरण बनाम लंबित अनुमोदन' : 'Registrations vs. pending approval'}
          footer={<Link to="/csd/beneficiaries" className="link font-semibold">{isHindi ? 'रजिस्ट्री देखें' : 'View registry'}</Link>}
        >
          <DonutChart data={charts.beneficiaryData} centerLabel={isHindi ? 'लाभार्थी' : 'Beneficiaries'} emptyMessage={isHindi ? 'अभी तक कोई लाभार्थी पंजीकृत नहीं' : 'No beneficiaries registered yet'} />
        </ChartPanel>

        <ChartPanel title={isHindi ? 'नेटवर्क कवरेज' : 'Network Coverage'} subtitle={isHindi ? 'पोर्टल में सक्रिय भागीदार और परिसंपत्तियां' : 'Active partners & assets across the portal'}>
          <RankedBars data={charts.network} />
        </ChartPanel>
      </div>

      <div className="dash-grid cols-2">
        <ChartPanel
          title={isHindi ? 'मांग मूल्य द्वारा शीर्ष क्षेत्रीय डिपो' : 'Top Regional Depots by Indent Value'}
          subtitle={isHindi ? 'प्रत्येक डिपो को आवंटित मांगों का स्वीकृत मूल्य' : 'Sanctioned value of indents allocated to each depot'}
        >
          <ColumnChart
            labels={charts.depotRows.map((d) => d.label)}
            series={[{ name: isHindi ? 'मांग मूल्य' : 'Indent value', values: charts.depotRows.map((d) => d.value), color: '#1a3f8f' }]}
            valueFormat={compactINR}
            emptyMessage={isHindi ? 'अभी तक कोई डिपो आवंटन नहीं' : 'No depot allocations yet'}
          />
        </ChartPanel>

        <ChartPanel title={isHindi ? 'सर्वाधिक मांग वाले उत्पाद' : 'Most Indented Products'} subtitle={isHindi ? 'लाभार्थियों द्वारा अनुरोधित शीर्ष आइटम' : 'Top items requested by beneficiaries'}>
          <RankedBars
            data={charts.productRows.map((p, i) => ({
              label: p.label,
              value: p.value,
              displayValue: isHindi ? `${p.value} मांगें` : `${p.value} ${p.value === 1 ? 'indent' : 'indents'}`,
              color: CHART_COLORS[i % CHART_COLORS.length],
            }))}
            emptyMessage={isHindi ? 'अभी तक कोई उत्पाद मांग नहीं' : 'No product indents yet'}
          />
        </ChartPanel>
      </div>

      {/* Escalated Helpdesk Cases */}
      <div className="mb-3">
        <Card
          title={isHindi ? 'मुख्यालय उच्चीकरण निगरानी मामले' : 'HQ Escalation Oversight Cases'}
          subtitle={isHindi ? 'सीधे संयुक्त निदेशक / सीएसडी मुख्यालय को अग्रेषित शिकायतें' : 'Grievances escalated directly to Joint Director / CSD Head Office'}
          actions={
            <Link to="/csd/support" className="link small font-semibold">
              {isHindi ? 'सभी सहायता मामले देखें' : 'View All Support Cases'}
            </Link>
          }
        >
          <div className="escalated-tickets-list flex-col gap-2">
            {escalatedTickets.length === 0 ? (
              <p className="muted small p-3">{isHindi ? 'कोई अनसुलझा उच्च-प्राथमिकता वाला उच्चीकृत मामला लंबित नहीं है।' : 'No unresolved high-priority escalations pending.'}</p>
            ) : (
              escalatedTickets.slice(0, 4).map((t) => (
                <div key={t._id || t.id} className="panel p-3 border-left-danger bg-red-soft">
                  <div className="between align-start mb-1">
                    <span className="font-semibold text-danger small block">
                      {t.ticketNo || t.id} · {t.category}
                    </span>
                    <span className="badge-pill badge-danger badge-sm">{isHindi ? `स्तर ${t.escalationLevel || 1} मुख्यालय` : `Level ${t.escalationLevel || 1} HQ`}</span>
                  </div>
                  <h4 className="font-semibold small mb-1">{t.subject}</h4>
                  <p className="small muted mb-2">{isHindi ? 'शिकायतकर्ता:' : 'Complainant:'} <b>{t.userName || (isHindi ? 'लाभार्थी' : 'Beneficiary')}</b></p>
                  <div className="between align-center">
                    <span className="micro text-danger font-semibold">{isHindi ? 'स्थिति:' : 'Status:'} {t.status}</span>
                    <Link to={`/csd/support/${t._id || t.id}`} className="btn sm out">
                      {isHindi ? 'मामले की जांच करें' : 'Investigate Case'}
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Demands Scrutiny Table */}
      <Card
        title={isHindi ? 'राष्ट्रीय मांग आवक' : 'National Demand Inflow'}
        subtitle={isHindi ? 'क्षेत्रीय कमांडों में सबमिट किए गए आवेदनों की लाइव कतार' : 'Live queue of applications submitted across regional commands'}
        actions={
          <Link to="/csd/demands" className="link small font-semibold">
            {isHindi ? 'सभी मांगें व स्वीकृतियां' : 'All Demands & Approvals'}
          </Link>
        }
      >
        <DataTable
          columns={demandColumns}
          data={demands.slice(0, 5)}
          loading={loading}
        />
      </Card>
    </div>
  );
}
