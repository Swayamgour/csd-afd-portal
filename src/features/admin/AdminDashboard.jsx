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

const TIMEFRAMES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '15d', label: '15 Days' },
  { key: '30d', label: '30 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'prev_month', label: 'Last Month' },
  { key: 'year', label: 'This Year' },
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
const shortDate = (raw) => {
  const str = String(raw || '');
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str.slice(-5);
  if (/^\d{4}-\d{2}$/.test(str)) return `${d.toLocaleString('en-IN', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

export const AdminDashboard = () => {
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
      showToast('✓ Admin dashboard metrics & charts synchronized with database.');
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

    const trendLabels = demandTrends.map((d) => shortDate(d.date));
    const trendCounts = demandTrends.map((d) => Number(d.count) || 0);
    const trendVolumes = demandTrends.map((d) => Number(d.volume) || 0);

    const depotBars = [...depotWise]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 8)
      .map((d, i) => ({
        label: d.depot || 'Unassigned',
        value: Number(d.count) || 0,
        displayValue: `${d.count} demands`,
        sub: `Order volume ${compactINR(d.amount)}`,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }));

    const oemBars = [...oemWise]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 8)
      .map((o, i) => ({
        label: o.oem || 'Unassigned',
        value: Number(o.count) || 0,
        displayValue: `${o.count} demands`,
        sub: `Order volume ${compactINR(o.amount)}`,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }));

    const beneficiaries = [
      { label: 'Verified / Approved', value: verifiedBeneficiaries, color: STATUS_COLORS.success },
      { label: 'Pending verification', value: pendingBeneficiaryVerification, color: STATUS_COLORS.warning },
    ];

    const network = [
      { label: 'Products', a: activeProducts, t: totalProducts },
      { label: 'Dealers', a: activeDealers, t: totalDealers },
      { label: 'URC Canteens', a: activeUrcs, t: totalUrcs },
      { label: 'Regional Depots', a: activeDepots, t: totalDepots },
      { label: 'OEM Partners', a: activeOems, t: totalOems },
    ].map((n, i) => ({
      label: n.label,
      value: Number(n.t) || 0,
      displayValue: `${Number(n.a) || 0} active / ${Number(n.t) || 0}`,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));

    const demandFlow = [
      { label: 'Processing', value: processingDemands, color: '#8b5cf6' },
      { label: 'Pending payment', value: pendingPaymentDemands, color: STATUS_COLORS.warning },
      { label: 'Approved', value: approvedDemands, color: STATUS_COLORS.success },
      { label: 'Rejected', value: rejectedDemands, color: STATUS_COLORS.danger },
      { label: 'Completed orders', value: completedOrders, color: '#0b7a45' },
    ];

    return { statusData, trendLabels, trendCounts, trendVolumes, depotBars, oemBars, beneficiaries, network, demandFlow };
  }, [
    statusWise, demandTrends, depotWise, oemWise,
    verifiedBeneficiaries, pendingBeneficiaryVerification,
    activeProducts, totalProducts, activeDealers, totalDealers, activeUrcs, totalUrcs,
    activeDepots, totalDepots, activeOems, totalOems,
    processingDemands, pendingPaymentDemands, approvedDemands, rejectedDemands, completedOrders,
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
        title="System Administrator Dashboard"
        subtitle="Real-time operational intelligence, master catalog management, and supply chain telemetry"
        breadcrumbs={[{ label: 'System Admin', href: '/admin/dashboard' }, { label: 'Dashboard' }]}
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
              {isRefreshing ? 'Syncing...' : 'Sync Data'}
            </Button>
            <Link to="/admin/demands">
              <Button variant="outline" size="sm">
                <FileCheck size={14} className="mr-xs" /> All Demands
              </Button>
            </Link>
            <Link to="/admin/users">
              <Button variant="primary" size="sm">
                <Users size={14} className="mr-xs" /> User Directory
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
              Operational Demand & Fulfillment Lifecycle
            </h3>
          </div>
          <div className="kpi-grid">
            <SummaryStatCard
              title="Total Demands"
              count={totalDemands}
              icon={<ShoppingBag size={20} className="icon-blue" />}
              variant="blue"
            />
            <SummaryStatCard
              title="Processing Demands"
              count={processingDemands}
              icon={<Clock size={20} className="icon-amber" />}
              variant="amber"
            />
            <SummaryStatCard
              title="Pending Payment"
              count={pendingPaymentDemands}
              icon={<IndianRupee size={20} className="icon-orange" />}
              variant="orange"
            />
            <SummaryStatCard
              title="Approved Demands"
              count={approvedDemands}
              icon={<CheckCircle2 size={20} className="icon-green" />}
              variant="green"
            />
            <SummaryStatCard
              title="Rejected Demands"
              count={rejectedDemands}
              icon={<XCircle size={20} className="icon-red" />}
              variant="red"
            />
            <SummaryStatCard
              title="Completed Orders"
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
              Catalog & Organizational Master Entities
            </h3>
          </div>
          <div className="kpi-grid">
            <SummaryStatCard
              title="Total Products"
              count={totalProducts}
              subtext={`${activeProducts} Active in Catalog`}
              icon={<Package size={20} className="icon-sky" />}
              variant="sky"
            />
            <SummaryStatCard
              title="Total OEMs"
              count={totalOems}
              subtext={`${activeOems} Active Manufacturers`}
              icon={<Building2 size={20} className="icon-purple" />}
              variant="purple"
            />
            <SummaryStatCard
              title="Total Dealers"
              count={totalDealers}
              subtext={`${activeDealers} Active Dealerships`}
              icon={<Store size={20} className="icon-indigo" />}
              variant="indigo"
            />
            <SummaryStatCard
              title="Total Depots"
              count={totalDepots}
              subtext={`${activeDepots} Operational Depots`}
              icon={<Warehouse size={20} className="icon-teal" />}
              variant="teal"
            />
            <SummaryStatCard
              title="Total URCs"
              count={totalUrcs}
              subtext={`${activeUrcs} Active Canteens`}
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
              Beneficiary Entitlement & Registrations
            </h3>
          </div>
          <div className="dashboard-kpi-grid-4">
            <SummaryStatCard
              title="Total Beneficiaries"
              count={totalBeneficiaries}
              subtext="Armed forces personnel & ex-servicemen"
              icon={<Users size={20} className="icon-slate" />}
              variant="slate"
            />
            <SummaryStatCard
              title="Pending Beneficiary Verification"
              count={pendingBeneficiaryVerification}
              subtext="Under CS Director review"
              icon={<Clock size={20} className="icon-amber" />}
              variant="amber"
              highlight={pendingBeneficiaryVerification > 0}
            />
            <SummaryStatCard
              title="Verified / Approved Beneficiaries"
              count={verifiedBeneficiaries}
              subtext="Eligible for online booking"
              icon={<UserCheck size={20} className="icon-green" />}
              variant="green"
            />
            <SummaryStatCard
              title="Total Revenue Realized"
              count={`₹${Number(totalRevenue).toLocaleString('en-IN')}`}
              subtext="Aggregated successful payments"
              icon={<IndianRupee size={20} className="icon-emerald" />}
              variant="emerald"
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: ANALYTICS & CHARTS */}
      <div className="chart-toolbar">
        <h2 className="dash-section-title chart-toolbar-title">
          <BarChart3 size={18} /> Analytics &amp; Supply Chain Insights
        </h2>
        <div className="seg-control" role="tablist" aria-label="Analytics period">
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
        <Loader label="Loading live analytics aggregation from database" />
      ) : (
        <>
          <div className="dash-grid cols-2-1">
            <ChartPanel
              title={`Demand Generation · ${timeframeLabel}`}
              subtitle={trendMetric === 'count' ? 'Number of demands raised per day' : 'Indent value raised per day'}
              actions={
                <div className="seg-control seg-sm">
                  <button type="button" className={`seg-btn ${trendMetric === 'count' ? 'is-active' : ''}`} onClick={() => setTrendMetric('count')}>
                    Count
                  </button>
                  <button type="button" className={`seg-btn ${trendMetric === 'volume' ? 'is-active' : ''}`} onClick={() => setTrendMetric('volume')}>
                    Value
                  </button>
                </div>
              }
              footer={
                <>
                  <span>Total demands: <b>{trendTotal}</b></span>
                  <span>Total value: <b>{compactINR(trendValueTotal)}</b></span>
                </>
              }
            >
              <TrendChart
                labels={charts.trendLabels}
                series={[
                  trendMetric === 'count'
                    ? { name: 'Demands', values: charts.trendCounts, color: '#1a3f8f' }
                    : { name: 'Indent value', values: charts.trendVolumes, color: '#0f9d58' },
                ]}
                valueFormat={trendMetric === 'count' ? undefined : compactINR}
                emptyMessage={`No demand records found for ${timeframeLabel}`}
              />
            </ChartPanel>

            <ChartPanel title="Demand Status Distribution" subtitle={`Pipeline stage · ${timeframeLabel}`}>
              <DonutChart
                data={charts.statusData}
                centerLabel="Total demands"
                emptyMessage="No demands in this period"
              />
            </ChartPanel>
          </div>

          <div className="dash-grid cols-2">
            <ChartPanel title="Depot Processing Load" subtitle="Depots with the most demands in this period">
              <RankedBars data={charts.depotBars} emptyMessage="No depot demands recorded for this period" />
            </ChartPanel>
            <ChartPanel title="Top Manufacturers (OEMs)" subtitle="OEMs ranked by demand volume in this period">
              <RankedBars data={charts.oemBars} emptyMessage="No manufacturer demand records for this period" />
            </ChartPanel>
          </div>

          <div className="dash-grid cols-3">
            <ChartPanel title="Overall Demand Outcome" subtitle="All-time position of indents">
              <DonutChart data={charts.demandFlow} centerLabel="Indents" centerValue={totalDemands} emptyMessage="No demands yet" />
            </ChartPanel>
            <ChartPanel
              title="Beneficiary Verification"
              subtitle="Registrations vs. pending approval"
              footer={<Link to="/admin/users" className="link font-semibold">Open user directory</Link>}
            >
              <DonutChart data={charts.beneficiaries} centerLabel="Beneficiaries" centerValue={totalBeneficiaries} emptyMessage="No beneficiaries registered yet" />
            </ChartPanel>
            <ChartPanel title="Network Coverage" subtitle="Active vs. total master records">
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
