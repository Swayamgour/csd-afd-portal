import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import { Button } from '../../components/common/Button.jsx';
import {
  ChartPanel,
  DonutChart,
  TrendChart,
  RankedBars,
  STATUS_COLORS,
  CHART_COLORS,
  compactINR,
} from '../../components/common/Charts.jsx';
import { STATUS_LABELS, upper } from '../../utils/demandStatus.js';
import { useGetAdminSummaryQuery, useGetAdminAnalyticsQuery } from '../../redux/api/adminApi.js';

import { Users, UserCheck, Clock, CheckCircle2, RefreshCw, Building2, Store, Warehouse, Layers, ShoppingBag, IndianRupee, Package, Shield, FileCheck, XCircle, BarChart3 } from 'lucide-react';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

const getTimeframes = (isHindi) => [
  { key: 'today', label: isHindi ? 'आज' : 'Today' },
  { key: '7d', label: isHindi ? '7 दिन' : '7 Days' },
  { key: '15d', label: isHindi ? '15 दिन' : '15 Days' },
  { key: '30d', label: isHindi ? '30 दिन' : '30 Days' },
  { key: 'month', label: isHindi ? 'इस माह' : 'This Month' },
  { key: 'prev_month', label: isHindi ? 'पिछला माह' : 'Last Month' },
  { key: 'year', label: isHindi ? 'इस वर्ष' : 'This Year' },
];

const STATUS_TONE = {
  CREATED: STATUS_COLORS.info,
  APPROVED: STATUS_COLORS.brand,
  PAYMENT_PENDING: STATUS_COLORS.warning,
  PAID: '#06b6d4',
  PROCESSING: '#8b5cf6',
  SUPPLY_ORDER_ISSUED: STATUS_COLORS.success,
  COMPLETED: '#0b7a45',
  REJECTED: STATUS_COLORS.danger,
  CANCELLED: '#b42318',
  EXPIRED: STATUS_COLORS.neutral,
  REFUNDED: '#b8861f',
};

// 'YYYY-MM-DD' -> '07 Dec', 'YYYY-MM' -> 'Dec 26'
const shortDate = (raw, locale = 'en-IN') => {
  const str = String(raw || '');
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str.slice(-5);
  if (/^\d{4}-\d{2}$/.test(str)) return `${d.toLocaleString(locale, { month: 'short' })} ${String(d.getFullYear()).slice(2)}`;
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
};

export const AdminDashboard = () => {
  const { isHindi, locale } = useTranslation();
  const TIMEFRAMES = useMemo(() => getTimeframes(isHindi), [isHindi]);
  // Timeframe filter for analytics & charts
  const [timeframe, setTimeframe] = useState('30d');
  const [trendMetric, setTrendMetric] = useState('count'); // 'count' | 'volume'
  const [toastMessage, setToastMessage] = useState('');

  const {
    data: summaryData,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useGetAdminSummaryQuery();

  const {
    data: analyticsData,
    isLoading: isAnalyticsLoading,
    isFetching: isAnalyticsFetching,
    refetch: refetchAnalytics,
  } = useGetAdminAnalyticsQuery({ timeframe });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleRefreshAll = async () => {
    try {
      await Promise.all([refetchSummary(), refetchAnalytics()]);
      showToast(isHindi ? '✓ एडमिन डैशबोर्ड मीट्रिक्स और चार्ट डेटाबेस के साथ सिंक किए गए।' : '✓ Admin dashboard metrics & charts synchronized with database.');
    } catch (e) {
      console.error('[AdminDashboard] Refresh error:', e);
    }
  };

  // Safe numbers from live database summary
  const s = summaryData || {};
  const totalBeneficiaries = s.totalBeneficiaries ?? 0;
  const pendingBeneficiaryVerification = s.pendingBeneficiaryVerification ?? 0;
  const verifiedBeneficiaries = s.verifiedBeneficiaries ?? 0;

  const totalProducts = s.totalProducts ?? 0;
  const activeProducts = s.activeProducts ?? 0;

  const totalOems = s.totalOems ?? 0;
  const activeOems = s.activeOems ?? 0;

  const totalDealers = s.totalDealers ?? 0;
  const activeDealers = s.activeDealers ?? 0;

  const totalDepots = s.totalDepots ?? 0;
  const activeDepots = s.activeDepots ?? 0;

  const totalUrcs = s.totalUrcs ?? 0;
  const activeUrcs = s.activeUrcs ?? 0;

  const totalDemands = s.totalDemands ?? 0;
  const processingDemands = s.processingDemands ?? 0;
  const pendingPaymentDemands = s.pendingPaymentDemands ?? 0;
  const approvedDemands = s.approvedDemands ?? 0;
  const rejectedDemands = s.rejectedDemands ?? 0;
  const completedOrders = s.completedOrders ?? 0;
  const totalRevenue = s.totalRevenue ?? 0;

  // Analytics datasets
  const demandTrends = analyticsData?.demandTrends || [];
  const depotWise = analyticsData?.depotWise || [];
  const oemWise = analyticsData?.oemWise || [];
  const statusWise = analyticsData?.statusWise || {};
  const timeframeLabel = TIMEFRAMES.find((t) => t.key === timeframe)?.label || timeframe;

  const charts = useMemo(() => {
    const statusData = Object.entries(statusWise)
      .filter(([, v]) => Number(v) > 0)
      .map(([k, v], i) => ({
        label: STATUS_LABELS[upper(k)] || k.replace(/_/g, ' '),
        value: Number(v),
        color: STATUS_TONE[upper(k)] || CHART_COLORS[i % CHART_COLORS.length],
      }));

    const trendLabels = demandTrends.map((d) => shortDate(d.date, locale));
    const trendCounts = demandTrends.map((d) => Number(d.count) || 0);
    const trendVolumes = demandTrends.map((d) => Number(d.volume) || 0);

    const depotBars = [...depotWise]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 8)
      .map((d, i) => ({
        label: d.depot || (isHindi ? 'अनावंटित' : 'Unassigned'),
        value: Number(d.count) || 0,
        displayValue: isHindi ? `${d.count} मांगें` : `${d.count} demands`,
        sub: `${isHindi ? 'आदेश मात्रा' : 'Order volume'} ${compactINR(d.amount)}`,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }));

    const oemBars = [...oemWise]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 8)
      .map((o, i) => ({
        label: o.oem || (isHindi ? 'अनावंटित' : 'Unassigned'),
        value: Number(o.count) || 0,
        displayValue: isHindi ? `${o.count} मांगें` : `${o.count} demands`,
        sub: `${isHindi ? 'आदेश मात्रा' : 'Order volume'} ${compactINR(o.amount)}`,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }));

    const beneficiaries = [
      { label: isHindi ? 'सत्यापित / स्वीकृत' : 'Verified / Approved', value: verifiedBeneficiaries, color: STATUS_COLORS.success },
      { label: isHindi ? 'सत्यापन लंबित' : 'Pending verification', value: pendingBeneficiaryVerification, color: STATUS_COLORS.warning },
    ];

    const network = [
      { label: isHindi ? 'उत्पाद' : 'Products', a: activeProducts, t: totalProducts },
      { label: isHindi ? 'डीलर' : 'Dealers', a: activeDealers, t: totalDealers },
      { label: isHindi ? 'यूआरसी कैंटीन' : 'URC Canteens', a: activeUrcs, t: totalUrcs },
      { label: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depots', a: activeDepots, t: totalDepots },
      { label: isHindi ? 'OEM भागीदार' : 'OEM Partners', a: activeOems, t: totalOems },
    ].map((n, i) => ({
      label: n.label,
      value: Number(n.t) || 0,
      displayValue: isHindi ? `${Number(n.a) || 0} सक्रिय / ${Number(n.t) || 0}` : `${Number(n.a) || 0} active / ${Number(n.t) || 0}`,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

    const demandFlow = [
      { label: isHindi ? 'प्रक्रियाधीन' : 'Processing', value: processingDemands, color: '#8b5cf6' },
      { label: isHindi ? 'भुगतान लंबित' : 'Pending payment', value: pendingPaymentDemands, color: STATUS_COLORS.warning },
      { label: isHindi ? 'स्वीकृत' : 'Approved', value: approvedDemands, color: STATUS_COLORS.success },
      { label: isHindi ? 'अस्वीकृत' : 'Rejected', value: rejectedDemands, color: STATUS_COLORS.danger },
      { label: isHindi ? 'पूर्ण आदेश' : 'Completed orders', value: completedOrders, color: '#0b7a45' },
    ];

    return { statusData, trendLabels, trendCounts, trendVolumes, depotBars, oemBars, beneficiaries, network, demandFlow };
  }, [
    statusWise, demandTrends, depotWise, oemWise,
    verifiedBeneficiaries, pendingBeneficiaryVerification,
    activeProducts, totalProducts, activeDealers, totalDealers, activeUrcs, totalUrcs,
    activeDepots, totalDepots, activeOems, totalOems,
    processingDemands, pendingPaymentDemands, approvedDemands, rejectedDemands, completedOrders,
    isHindi, locale,
  ]);

  const trendTotal = charts.trendCounts.reduce((a, b) => a + b, 0);
  const trendValueTotal = charts.trendVolumes.reduce((a, b) => a + b, 0);

  const isRefreshing = isSummaryFetching || isAnalyticsFetching;

  return (
    <div className="dashboard-page admin-dashboard-page">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="admin-toast-success">
          <CheckCircle2 size={18} />
          {toastMessage}
        </div>
      )}

      {/* HEADER */}
      <PageHeader
        title={isHindi ? 'सिस्टम प्रशासक डैशबोर्ड' : 'System Administrator Dashboard'}
        subtitle={isHindi ? 'रीयल-टाइम परिचालन बुद्धिमत्ता, मास्टर कैटलॉग प्रबंधन और आपूर्ति श्रृंखला टेलीमेट्री' : 'Real-time operational intelligence, master catalog management, and supply chain telemetry'}
        breadcrumbs={[{ label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' }, { label: isHindi ? 'डैशबोर्ड' : 'Dashboard' }]}
        actions={
          <div className="flex-align-center-gap-sm">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <Loader variant="inline" size="sm" className="mr-xs" />
              ) : (
                <RefreshCw size={14} className="mr-xs" />
              )}
              {isRefreshing ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'डेटा सिंक करें' : 'Sync Data')}
            </Button>
            <Link to="/admin/demands">
              <Button variant="outline" size="sm">
                <FileCheck size={14} className="mr-xs" /> {isHindi ? 'सभी मांगें' : 'All Demands'}
              </Button>
            </Link>
            <Link to="/admin/users">
              <Button variant="primary" size="sm">
                <Users size={14} className="mr-xs" /> {isHindi ? 'उपयोगकर्ता निर्देशिका' : 'User Directory'}
              </Button>
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.admin} />

      {/* SECTION 1: 18 DYNAMIC SUMMARY CARDS (Grouped) */}
      <div className="dashboard-section">
        {/* GROUP A: DEMANDS & TRANSACTIONS */}
        <div className="dashboard-section">
          <div className="dashboard-section-head">
            <ShoppingBag size={18} className="text-blue-dark" />
            <h3 className="dashboard-section-title">
              {isHindi ? 'परिचालन मांग एवं पूर्ति जीवनचक्र' : 'Operational Demand & Fulfillment Lifecycle'}
            </h3>
          </div>
          <div className="kpi-grid">
            <SummaryStatCard
              title={isHindi ? 'कुल मांगें' : 'Total Demands'}
              count={totalDemands}
              icon={<ShoppingBag size={20} className="icon-blue" />}
              variant="blue"
            />
            <SummaryStatCard
              title={isHindi ? 'प्रक्रियाधीन मांगें' : 'Processing Demands'}
              count={processingDemands}
              icon={<Clock size={20} className="icon-amber" />}
              variant="amber"
            />
            <SummaryStatCard
              title={isHindi ? 'भुगतान लंबित' : 'Pending Payment'}
              count={pendingPaymentDemands}
              icon={<IndianRupee size={20} className="icon-orange" />}
              variant="orange"
            />
            <SummaryStatCard
              title={isHindi ? 'स्वीकृत मांगें' : 'Approved Demands'}
              count={approvedDemands}
              icon={<CheckCircle2 size={20} className="icon-green" />}
              variant="green"
            />
            <SummaryStatCard
              title={isHindi ? 'अस्वीकृत मांगें' : 'Rejected Demands'}
              count={rejectedDemands}
              icon={<XCircle size={20} className="icon-red" />}
              variant="red"
            />
            <SummaryStatCard
              title={isHindi ? 'पूर्ण आदेश' : 'Completed Orders'}
              count={completedOrders}
              icon={<Package size={20} className="icon-emerald" />}
              variant="emerald"
            />
          </div>
        </div>

        {/* GROUP B: MASTER DATA (OEM, DEALER, DEPOT, URC, PRODUCTS) */}
        <div className="dashboard-section">
          <div className="dashboard-section-head">
            <Layers size={18} className="text-teal" />
            <h3 className="dashboard-section-title">
              {isHindi ? 'कैटलॉग एवं संगठनात्मक मास्टर इकाइयाँ' : 'Catalog & Organizational Master Entities'}
            </h3>
          </div>
          <div className="kpi-grid">
            <SummaryStatCard
              title={isHindi ? 'कुल उत्पाद' : 'Total Products'}
              count={totalProducts}
              subtext={isHindi ? `कैटलॉग में ${activeProducts} सक्रिय` : `${activeProducts} Active in Catalog`}
              icon={<Package size={20} className="icon-sky" />}
              variant="sky"
            />
            <SummaryStatCard
              title={isHindi ? 'कुल OEM' : 'Total OEMs'}
              count={totalOems}
              subtext={isHindi ? `${activeOems} सक्रिय निर्माता` : `${activeOems} Active Manufacturers`}
              icon={<Building2 size={20} className="icon-purple" />}
              variant="purple"
            />
            <SummaryStatCard
              title={isHindi ? 'कुल डीलर' : 'Total Dealers'}
              count={totalDealers}
              subtext={isHindi ? `${activeDealers} सक्रिय डीलरशिप` : `${activeDealers} Active Dealerships`}
              icon={<Store size={20} className="icon-indigo" />}
              variant="indigo"
            />
            <SummaryStatCard
              title={isHindi ? 'कुल डिपो' : 'Total Depots'}
              count={totalDepots}
              subtext={isHindi ? `${activeDepots} परिचालन डिपो` : `${activeDepots} Operational Depots`}
              icon={<Warehouse size={20} className="icon-teal" />}
              variant="teal"
            />
            <SummaryStatCard
              title={isHindi ? 'कुल यूआरसी' : 'Total URCs'}
              count={totalUrcs}
              subtext={isHindi ? `${activeUrcs} सक्रिय कैंटीन` : `${activeUrcs} Active Canteens`}
              icon={<Shield size={20} className="icon-sky" />}
              variant="sky"
            />
          </div>
        </div>

        {/* GROUP C: BENEFICIARY DIRECTORY COUNTS */}
        <div>
          <div className="dashboard-section-head">
            <Users size={18} className="text-slate-600" />
            <h3 className="dashboard-section-title">
              {isHindi ? 'लाभार्थी पात्रता एवं पंजीकरण' : 'Beneficiary Entitlement & Registrations'}
            </h3>
          </div>
          <div className="dashboard-kpi-grid-4">
            <SummaryStatCard
              title={isHindi ? 'कुल लाभार्थी' : 'Total Beneficiaries'}
              count={totalBeneficiaries}
              subtext={isHindi ? 'सशस्त्र बल कार्मिक एवं पूर्व सैनिक' : 'Armed forces personnel & ex-servicemen'}
              icon={<Users size={20} className="icon-slate" />}
              variant="slate"
            />
            <SummaryStatCard
              title={isHindi ? 'लंबित लाभार्थी सत्यापन' : 'Pending Beneficiary Verification'}
              count={pendingBeneficiaryVerification}
              subtext={isHindi ? 'सीएस निदेशक समीक्षाधीन' : 'Under CS Director review'}
              icon={<Clock size={20} className="icon-amber" />}
              variant="amber"
              highlight={pendingBeneficiaryVerification > 0}
            />
            <SummaryStatCard
              title={isHindi ? 'सत्यापित / स्वीकृत लाभार्थी' : 'Verified / Approved Beneficiaries'}
              count={verifiedBeneficiaries}
              subtext={isHindi ? 'ऑनलाइन बुकिंग के लिए पात्र' : 'Eligible for online booking'}
              icon={<UserCheck size={20} className="icon-green" />}
              variant="green"
            />
            <SummaryStatCard
              title={isHindi ? 'कुल प्राप्त राजस्व' : 'Total Revenue Realized'}
              count={`₹${Number(totalRevenue).toLocaleString(locale)}`}
              subtext={isHindi ? 'समेकित सफल भुगतान' : 'Aggregated successful payments'}
              icon={<IndianRupee size={20} className="icon-emerald" />}
              variant="emerald"
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: ANALYTICS & CHARTS */}
      <div className="chart-toolbar">
        <h2 className="dash-section-title chart-toolbar-title">
          <BarChart3 size={18} /> {isHindi ? 'विश्लेषण एवं आपूर्ति श्रृंखला अंतर्दृष्टि' : 'Analytics & Supply Chain Insights'}
        </h2>
        <div className="seg-control" role="tablist" aria-label={isHindi ? 'विश्लेषण अवधि' : 'Analytics period'}>
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.key}
              type="button"
              role="tab"
              aria-selected={timeframe === tf.key}
              onClick={() => setTimeframe(tf.key)}
              className={`seg-btn ${timeframe === tf.key ? 'is-active' : ''}`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {isAnalyticsLoading ? (
        <Loader label={isHindi ? 'डेटाबेस से लाइव विश्लेषण लोड हो रहा है' : 'Loading live analytics aggregation from database'} />
      ) : (
        <>
          <div className="dash-grid cols-2-1">
            <ChartPanel
              title={`${isHindi ? 'मांग सृजन' : 'Demand Generation'} · ${timeframeLabel}`}
              subtitle={trendMetric === 'count' ? (isHindi ? 'प्रतिदिन दर्ज मांगों की संख्या' : 'Number of demands raised per day') : (isHindi ? 'प्रतिदिन दर्ज इंडेंट मूल्य' : 'Indent value raised per day')}
              actions={
                <div className="seg-control seg-sm">
                  <button type="button" className={`seg-btn ${trendMetric === 'count' ? 'is-active' : ''}`} onClick={() => setTrendMetric('count')}>
                    {isHindi ? 'संख्या' : 'Count'}
                  </button>
                  <button type="button" className={`seg-btn ${trendMetric === 'volume' ? 'is-active' : ''}`} onClick={() => setTrendMetric('volume')}>
                    {isHindi ? 'मूल्य' : 'Value'}
                  </button>
                </div>
              }
              footer={
                <>
                  <span>{isHindi ? 'कुल मांगें:' : 'Total demands:'} <b>{trendTotal}</b></span>
                  <span>{isHindi ? 'कुल मूल्य:' : 'Total value:'} <b>{compactINR(trendValueTotal)}</b></span>
                </>
              }
            >
              <TrendChart
                labels={charts.trendLabels}
                series={[
                  trendMetric === 'count'
                    ? { name: isHindi ? 'मांगें' : 'Demands', values: charts.trendCounts, color: '#1a3f8f' }
                    : { name: isHindi ? 'इंडेंट मूल्य' : 'Indent value', values: charts.trendVolumes, color: '#0f9d58' },
                ]}
                valueFormat={trendMetric === 'count' ? undefined : compactINR}
                emptyMessage={isHindi ? `${timeframeLabel} के लिए कोई मांग रिकॉर्ड नहीं मिला` : `No demand records found for ${timeframeLabel}`}
              />
            </ChartPanel>

            <ChartPanel title={isHindi ? 'मांग स्थिति वितरण' : 'Demand Status Distribution'} subtitle={`${isHindi ? 'पाइपलाइन चरण' : 'Pipeline stage'} · ${timeframeLabel}`}>
              <DonutChart
                data={charts.statusData}
                centerLabel={isHindi ? 'कुल मांगें' : 'Total demands'}
                emptyMessage={isHindi ? 'इस अवधि में कोई मांग नहीं' : 'No demands in this period'}
              />
            </ChartPanel>
          </div>

          <div className="dash-grid cols-2">
            <ChartPanel title={isHindi ? 'डिपो प्रसंस्करण भार' : 'Depot Processing Load'} subtitle={isHindi ? 'इस अवधि में सर्वाधिक मांग वाले डिपो' : 'Depots with the most demands in this period'}>
              <RankedBars data={charts.depotBars} emptyMessage={isHindi ? 'इस अवधि के लिए कोई डिपो मांग दर्ज नहीं' : 'No depot demands recorded for this period'} />
            </ChartPanel>
            <ChartPanel title={isHindi ? 'शीर्ष निर्माता (OEMs)' : 'Top Manufacturers (OEMs)'} subtitle={isHindi ? 'इस अवधि में मांग मात्रा के आधार पर OEM रैंकिंग' : 'OEMs ranked by demand volume in this period'}>
              <RankedBars data={charts.oemBars} emptyMessage={isHindi ? 'इस अवधि के लिए कोई निर्माता मांग रिकॉर्ड नहीं' : 'No manufacturer demand records for this period'} />
            </ChartPanel>
          </div>

          <div className="dash-grid cols-3">
            <ChartPanel title={isHindi ? 'समग्र मांग परिणाम' : 'Overall Demand Outcome'} subtitle={isHindi ? 'इंडेंट की सर्वकालिक स्थिति' : 'All-time position of indents'}>
              <DonutChart data={charts.demandFlow} centerLabel={isHindi ? 'इंडेंट' : 'Indents'} centerValue={totalDemands} emptyMessage={isHindi ? 'अभी तक कोई मांग नहीं' : 'No demands yet'} />
            </ChartPanel>
            <ChartPanel
              title={isHindi ? 'लाभार्थी सत्यापन' : 'Beneficiary Verification'}
              subtitle={isHindi ? 'पंजीकरण बनाम लंबित अनुमोदन' : 'Registrations vs. pending approval'}
              footer={<Link to="/admin/users" className="link font-semibold">{isHindi ? 'उपयोगकर्ता निर्देशिका खोलें' : 'Open user directory'}</Link>}
            >
              <DonutChart data={charts.beneficiaries} centerLabel={isHindi ? 'लाभार्थी' : 'Beneficiaries'} centerValue={totalBeneficiaries} emptyMessage={isHindi ? 'अभी तक कोई लाभार्थी पंजीकृत नहीं' : 'No beneficiaries registered yet'} />
            </ChartPanel>
            <ChartPanel title={isHindi ? 'नेटवर्क कवरेज' : 'Network Coverage'} subtitle={isHindi ? 'सक्रिय बनाम कुल मास्टर रिकॉर्ड' : 'Active vs. total master records'}>
              <RankedBars data={charts.network} />
            </ChartPanel>
          </div>
        </>
      )}

    </div>
  );
};

// Summary cards use the same shared StatCard as every other role dashboard
const SUMMARY_VARIANT = {
  blue: 'primary', indigo: 'primary', sky: 'info', teal: 'info',
  green: 'success', emerald: 'success', amber: 'warning', orange: 'warning',
  red: 'danger', purple: 'default', slate: 'default',
};

const SummaryStatCard = ({ title, count, subtext, icon, variant = 'slate' }) => {
  const iconNode = React.isValidElement(icon)
    ? React.cloneElement(icon, { className: undefined, size: 20 })
    : icon;
  return (
    <StatCard
      title={title}
      value={count}
      subtext={subtext}
      iconNode={iconNode}
      variant={SUMMARY_VARIANT[variant] || 'default'}
    />
  );
};

export default AdminDashboard;
