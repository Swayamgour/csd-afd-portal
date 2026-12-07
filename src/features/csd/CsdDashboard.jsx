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

export default function CsdDashboard() {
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
      { label: 'Products', active: summary.activeProducts, total: summary.totalProducts },
      { label: 'Dealers', active: summary.activeDealers, total: summary.totalDealers },
      { label: 'URC Canteens', active: summary.activeUrcs, total: summary.totalUrcs },
      { label: 'Regional Depots', active: summary.activeDepots, total: summary.totalDepots },
      { label: 'OEM Partners', active: summary.activeOems, total: summary.totalOems },
    ].map((n, i) => ({
      label: n.label,
      value: Number(n.total) || 0,
      displayValue: `${Number(n.active) || 0} active / ${Number(n.total) || 0}`,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

    // 7. beneficiary verification
    const verified = Number(summary.verifiedBeneficiaries) || 0;
    const pending = Number(summary.pendingBeneficiaryVerification) || 0;
    const beneficiaryData = [
      { label: 'Verified', value: verified, color: STATUS_COLORS.success },
      { label: 'Pending approval', value: pending, color: STATUS_COLORS.warning },
    ];

    const totalValue = demands.reduce((a, d) => a + amountOf(d), 0);

    return { statusData, payData, months, raised, sanctioned, value, depotRows, productRows, network, beneficiaryData, totalValue };
  }, [demands, summary]);

  const handleRefresh = async () => {
    await Promise.all([refetchSummary(), refetchDemands(), refetchTickets()]);
  };

  const demandColumns = [
    {
      header: 'Demand ID',
      accessor: 'demandNo',
      render: (row) => <span className="font-semibold text-brand">{row.demandNo || row._id}</span>,
    },
    {
      header: 'Applicant',
      accessor: 'beneficiaryId',
      render: (row) => (
        <div>
          <span className="font-semibold block">{row.beneficiaryId?.fullName || 'Applicant'}</span>
          <span className="micro muted">{row.beneficiaryId?.serviceNumber || ''}</span>
        </div>
      ),
    },
    {
      header: 'Item / Vehicle',
      accessor: 'productSnapshot',
      render: (row) => row.productSnapshot?.name || row.productId?.name || 'AFD Product',
    },
    {
      header: 'Regional Depot',
      accessor: 'depotId',
      render: (row) => row.depotId?.name || 'Regional Depot',
    },
    {
      header: 'Sanction Value',
      accessor: 'totalAmount',
      render: (row) => `₹ ${(row.totalAmount || 0).toLocaleString('en-IN')}`,
    },
    { header: 'Status', accessor: 'status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Review',
      accessor: '_id',
      render: (row) => (
        <Link to={`/csd/demands/${row._id || row.id}`} className="btn sm out">
          <Eye size={14} /> View
        </Link>
      ),
    },
  ];

  return (
    <div className="dashboard-page csd-dashboard-page">
      <PageHeader
        title="CSD HO  Admin Dashboard"
        subtitle="National procurement oversight, policy enforcement, depot sanctions, and institutional dealer governance."
        actions={
          <div className="row gap-1">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={fetchingSummary}
              onClick={handleRefresh}
            >
              Sync Real-Time
            </Button>
            <Link to="/csd/reports" className="btn btn-primary">
              Generate National MIS Report
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.csd} />

      {/* Top Oversight KPIs */}
      <div className="kpi-grid">
        <StatCard
          title="Total Registered Beneficiaries"
          value={(summary.totalBeneficiaries ?? 0).toLocaleString('en-IN')}
          subtext="Armed Forces & Veterans"
          icon={Users}
          trend={{ value: `${summary.pendingBeneficiaryVerification ?? 0} Pending Approval`, isUp: true }}
          variant="primary"
          onClick={() => navigate('/csd/beneficiaries')}
        />
        <StatCard
          title="AFD Demands In Pipeline"
          value={summary.totalDemands ?? demands.length}
          subtext={`Active Depots: ${summary.activeDepots ?? 0}`}
          icon={FileText}
          variant="default"
          onClick={() => navigate('/csd/demands')}
        />
        <StatCard
          title="Treasury Collections"
          value={`₹ ${((summary.totalRevenue || 0) / 10000000).toFixed(2)} Cr`}
          subtext="Reconciled Collections"
          icon={CreditCard}
          trend={{ value: '100% matched', isUp: true }}
          variant="success"
          onClick={() => navigate('/csd/payments')}
        />
        <StatCard
          title="Escalated Grievances"
          value={`${escalatedTickets.length} Cases`}
          subtext="Requiring HQ Intervention"
          icon={ShieldAlert}
          variant={escalatedTickets.length > 0 ? 'danger' : 'default'}
          onClick={() => navigate('/csd/support')}
        />
      </div>

      {/* ---------------- Charts: demand flow ---------------- */}
      <h2 className="dash-section-title">Demand Overview</h2>
      <div className="dash-grid cols-2-1">
        <ChartPanel
          title="Demand Inflow Trend"
          subtitle="Indents raised vs. sanctioned over the last 6 months"
          footer={
            <>
              <span>Total indent value: <b>{compactINR(charts.totalValue)}</b></span>
              <Link to="/csd/demands" className="link font-semibold">Open all demands</Link>
            </>
          }
        >
          <TrendChart
            labels={charts.months.map((m) => m.label)}
            series={[
              { name: 'Demands raised', values: charts.raised, color: '#1a3f8f' },
              { name: 'Sanctioned / issued', values: charts.sanctioned, color: '#0f9d58' },
            ]}
            emptyMessage="No demands raised in the last 6 months"
          />
        </ChartPanel>

        <ChartPanel title="Demand Status Mix" subtitle="Current stage of every indent in the pipeline">
          <DonutChart
            data={charts.statusData}
            centerLabel="Total demands"
            centerValue={demands.length || summary.totalDemands || 0}
            emptyMessage="No demands in the pipeline yet"
            onSliceClick={() => navigate('/csd/demands')}
          />
        </ChartPanel>
      </div>

      {/* ---------------- Charts: money, people, network ---------------- */}
      <h2 className="dash-section-title">Collections, Beneficiaries & Network</h2>
      <div className="dash-grid cols-3">
        <ChartPanel title="Payment Status" subtitle="Settlement position of all indents">
          <DonutChart data={charts.payData} centerLabel="Indents" emptyMessage="No payment data yet" />
        </ChartPanel>

        <ChartPanel
          title="Beneficiary Verification"
          subtitle="Registrations vs. pending approval"
          footer={<Link to="/csd/beneficiaries" className="link font-semibold">View registry</Link>}
        >
          <DonutChart data={charts.beneficiaryData} centerLabel="Beneficiaries" emptyMessage="No beneficiaries registered yet" />
        </ChartPanel>

        <ChartPanel title="Network Coverage" subtitle="Active partners & assets across the portal">
          <RankedBars data={charts.network} />
        </ChartPanel>
      </div>

      <div className="dash-grid cols-2">
        <ChartPanel
          title="Top Regional Depots by Indent Value"
          subtitle="Sanctioned value of indents allocated to each depot"
        >
          <ColumnChart
            labels={charts.depotRows.map((d) => d.label)}
            series={[{ name: 'Indent value', values: charts.depotRows.map((d) => d.value), color: '#1a3f8f' }]}
            valueFormat={compactINR}
            emptyMessage="No depot allocations yet"
          />
        </ChartPanel>

        <ChartPanel title="Most Indented Products" subtitle="Top items requested by beneficiaries">
          <RankedBars
            data={charts.productRows.map((p, i) => ({
              label: p.label,
              value: p.value,
              displayValue: `${p.value} ${p.value === 1 ? 'indent' : 'indents'}`,
              color: CHART_COLORS[i % CHART_COLORS.length],
            }))}
            emptyMessage="No product indents yet"
          />
        </ChartPanel>
      </div>

      {/* Escalated Helpdesk Cases */}
      <div className="mb-3">
        <Card
          title="HQ Escalation Oversight Cases"
          subtitle="Grievances escalated directly to Joint Director / CSD Head Office"
          actions={
            <Link to="/csd/support" className="link small font-semibold">
              View All Support Cases
            </Link>
          }
        >
          <div className="escalated-tickets-list flex-col gap-2">
            {escalatedTickets.length === 0 ? (
              <p className="muted small p-3">No unresolved high-priority escalations pending.</p>
            ) : (
              escalatedTickets.slice(0, 4).map((t) => (
                <div key={t._id || t.id} className="panel p-3 border-left-danger bg-red-soft">
                  <div className="between align-start mb-1">
                    <span className="font-semibold text-danger small block">
                      {t.ticketNo || t.id} · {t.category}
                    </span>
                    <span className="badge-pill badge-danger badge-sm">Level {t.escalationLevel || 1} HQ</span>
                  </div>
                  <h4 className="font-semibold small mb-1">{t.subject}</h4>
                  <p className="small muted mb-2">Complainant: <b>{t.userName || 'Beneficiary'}</b></p>
                  <div className="between align-center">
                    <span className="micro text-danger font-semibold">Status: {t.status}</span>
                    <Link to={`/csd/support/${t._id || t.id}`} className="btn sm out">
                      Investigate Case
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
        title="National Demand Inflow"
        subtitle="Live queue of applications submitted across regional commands"
        actions={
          <Link to="/csd/demands" className="link small font-semibold">
            All Demands & Approvals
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
