import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, Truck, RefreshCw, Store, FileText } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { ErrorState } from '../../components/common/States.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetOemDashboardQuery } from '../../redux/api/oemApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function OemDashboard() {
  const { isHindi } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: dashboardData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetOemDashboardQuery();

  if (isLoading) {
    return (
      <div className="dashboard-page oem-dashboard-page">
        <PageHeader
          title={isHindi ? 'OEM संस्थागत निदेशालय' : 'OEM Institutional Directorate'}
          subtitle={isHindi ? 'निर्माता उत्पादन, डीलर आवंटन और ऑर्डर पाइपलाइन लोड हो रही है...' : 'Loading manufacturer production, dealer allocations, and order pipelines...'}
        />
        <Loader label={isHindi ? 'रीयल-टाइम OEM डैशबोर्ड आंकड़े लोड हो रहे हैं...' : 'Fetching real-time OEM dashboard metrics...'} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="oem-dashboard-page">
        <PageHeader
          title={isHindi ? 'OEM संस्थागत निदेशालय' : 'OEM Institutional Directorate'}
          subtitle={isHindi ? 'निर्माता रिपॉज़िटरी से कनेक्शन विफल' : 'Connection to manufacturer repository failed'}
        />
        <ErrorState
          title={isHindi ? 'OEM डैशबोर्ड लोड करने में असमर्थ' : 'Unable to load OEM Dashboard'}
          message={error?.data?.message || (isHindi ? 'प्रमाणीकरण या OEM डेटा प्राप्त करने में विफल।' : 'Failed to authenticate or fetch OEM data.')}
          onRetry={refetch}
        />
      </div>
    );
  }

  const d = dashboardData || {};
  const recentOrders = Array.isArray(d.recentOrders) ? d.recentOrders : [];
  const topProducts = Array.isArray(d.topProducts) ? d.topProducts : [];
  const topDealers = Array.isArray(d.topDealers) ? d.topDealers : [];
  const stateWise = Array.isArray(d.stateWiseDemand) ? d.stateWiseDemand : [];

  const orderColumns = [
    {
      header: isHindi ? 'सप्लाई ऑर्डर सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => (
        <span className="font-semibold text-brand font-mono">{r.orderNo || r._id}</span>
      ),
    },
    {
      header: isHindi ? 'डीलरशिप शोरूम' : 'Dealership Showroom',
      accessor: 'dealerId',
      render: (r) => (
        <div>
          <div className="font-medium">{r.dealerId?.name || '—'}</div>
          <div className="muted small">{r.dealerId?.city ? `${r.dealerId.city}, ${r.dealerId.state || ''}` : ''}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'सीएसडी डिपो' : 'CSD Depot',
      accessor: 'depotId',
      render: (r) => r.depotId?.name || r.depotId?.code || '—',
    },
    {
      header: isHindi ? 'चेसिस / VIN' : 'Chassis / VIN',
      accessor: 'delivery',
      render: (r) => (
        <span className="font-mono small">
          {r.delivery?.chassisNo || r.delivery?.trackingNo || (
            <span className="text-warning">{isHindi ? 'आवंटन लंबित' : 'Allocation Pending'}</span>
          )}
        </span>
      ),
    },
    {
      header: isHindi ? 'राशि' : 'Amount',
      accessor: 'amount',
      render: (r) => formatCurrency(r.amount || 0),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: '_id',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/oem/orders`)}
        >
          {isHindi ? 'ऑर्डर प्रबंधित करें' : 'Manage Order'}
        </Button>
      ),
    },
  ];

  return (
    <div className="oem-dashboard-page">
      <PageHeader
        title={`${isHindi ? 'OEM संस्थागत निदेशालय' : 'OEM Institutional Directorate'} · ${user?.company || user?.name || (isHindi ? 'निर्माता पोर्टल' : 'Manufacturer Portal')}`}
        subtitle={`${isHindi ? 'नोडल अधिकारी:' : 'Nodal Officer:'} ${user?.name} · ${isHindi ? 'संस्थागत रक्षा कोटा एवं फ़ैक्टरी पूर्ति प्रबंधन' : 'Institutional Defence Quota & Factory Fulfillment Management'}`}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={refetch}
          >
            {isHindi ? 'आंकड़े सिंक करें' : 'Sync Metrics'}
          </Button>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.oem} />

      {/* Main KPI Row */}
      <div className="kpi-grid">
        <StatCard
          title={isHindi ? 'सूचीबद्ध मॉडल' : 'Empaneled Models'}
          value={isHindi ? `${d.activeProducts ?? 0} सक्रिय` : `${d.activeProducts ?? 0} Active`}
          subtext={isHindi ? `कुल श्रृंखला: ${d.products ?? 0} मॉडल` : `Total Lineup: ${d.products ?? 0} Models`}
          icon={Package}
          variant="primary"
          onClick={() => navigate('/oem/products')}
        />
        <StatCard
          title={isHindi ? 'अधिकृत डीलरशिप' : 'Authorized Dealerships'}
          value={isHindi ? `${d.activeDealers ?? 0} सक्रिय` : `${d.activeDealers ?? 0} Active`}
          subtext={isHindi ? `नेटवर्क आकार: ${d.dealers ?? 0} शोरूम` : `Network Size: ${d.dealers ?? 0} Showrooms`}
          icon={Store}
          variant="default"
          onClick={() => navigate('/oem/dealers')}
        />
        <StatCard
          title={isHindi ? 'मांग पाइपलाइन' : 'Demand Pipeline'}
          value={d.pendingDemands ?? 0}
          subtext={isHindi ? `स्वीकृत: ${d.approvedDemands ?? 0} मांगें` : `Sanctioned: ${d.approvedDemands ?? 0} Demands`}
          icon={FileText}
          variant="warning"
          onClick={() => navigate('/oem/demands')}
        />
        <StatCard
          title={isHindi ? 'खुले सप्लाई ऑर्डर' : 'Open Supply Orders'}
          value={d.pendingOrders ?? 0}
          subtext={isHindi ? `प्रक्रियाधीन: ${d.processingOrders ?? 0} ऑर्डर` : `In Process: ${d.processingOrders ?? 0} Orders`}
          icon={Truck}
          variant="warning"
          onClick={() => navigate('/oem/orders')}
        />
        {/* <StatCard
          title="Factory Dispatched"
          value={`${d.completedOrders ?? 0} Units`}
          subtext="Delivered via authorized network"
          icon={CheckCircle2}
          variant="success"
          onClick={() => navigate('/oem/orders')}
        /> */}
      </div>

      {/* Quick Navigation Cards */}
      {/* <div className="grid-3-col gap-2 mb-3">
        <Card title="Catalog & Empanelment" subtitle="Manage CSD index numbers and rate contracts">
          <p className="muted small mb-2">
            Register new automobile variants, submit HO negotiated rates, and monitor CSD rate contract empanelment.
          </p>
          <div className="flex gap-1">
            <Button size="sm" variant="primary" icon={Package} onClick={() => navigate('/oem/products')}>
              Manage Lineup
            </Button>
            <Button size="sm" variant="outline" icon={Layers} onClick={() => navigate('/oem/dealer-products')}>
              Dealer Allotments
            </Button>
          </div>
        </Card>

        <Card title="Dealer Network & State Pricing" subtitle="Authorize regional dealers and state ceiling tariffs">
          <p className="muted small mb-2">
            Configure dealership product mappings, depot appointments, and state-wise published AFD pricing tiers.
          </p>
          <div className="flex gap-1">
            <Button size="sm" variant="primary" icon={Store} onClick={() => navigate('/oem/dealers')}>
              Dealer Network
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/oem/pricing')}>
              State Pricing
            </Button>
          </div>
        </Card>

        <Card title="Fulfillment Reports & MIS" subtitle="Download dispatch registers and demand pipeline summaries">
          <p className="muted small mb-2">
            Export institutional delivery performance logs, supply order turnaround records, and demand reconciliations.
          </p>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" icon={TrendingUp} onClick={() => navigate('/oem/reports')}>
              View MIS Reports
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigate('/oem/profile')}>
              Corporate Profile
            </Button>
          </div>
        </Card>
      </div> */}

      {/* Active Supply Orders Table */}
      {/* <Card
        title="Active Institutional Supply Orders"
        subtitle="Recent CSD supply orders requiring chassis VIN allocation, invoice Stamping, or dealer delivery"
        actions={
          <Link to="/oem/orders" className="link small font-semibold">
            View All Orders &rarr;
          </Link>
        }
        className="mb-3 mt-3"
      >
        <DataTable
          columns={orderColumns}
          data={recentOrders}
          emptyTitle="No recent supply orders"
          emptyText="There are currently no supply orders assigned to your OEM."
        />
      </Card> */}

      {/* Analytics Breakdown Grid */}
     
    </div>
  );
}
