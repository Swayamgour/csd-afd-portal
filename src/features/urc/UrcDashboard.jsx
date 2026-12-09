import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FileText, CheckCircle2, Truck, Clock, Package, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetOrdersQuery, useGetDemandsQuery } from '../../redux/api/demandApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function UrcDashboard() {
  const { t, locale, isHindi } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: ordersData,
    isLoading: loadingOrders,
    isFetching: fetchingOrders,
    refetch: refetchOrders,
  } = useGetOrdersQuery();

  const {
    data: demandsData,
    isLoading: loadingDemands,
    refetch: refetchDemands,
  } = useGetDemandsQuery();

  const orders = Array.isArray(ordersData?.items)
    ? ordersData.items
    : Array.isArray(ordersData)
    ? ordersData
    : [];

  const demands = Array.isArray(demandsData?.items)
    ? demandsData.items
    : Array.isArray(demandsData)
    ? demandsData
    : [];

  const loading = loadingOrders || loadingDemands;

  // 5 Scoped Cards: Received Orders, Processing, Ready, Completed, Pending
  const receivedOrdersCount = orders.length;
  const processingCount = orders.filter((o) => ['PROCESSING', 'ALLOCATED'].includes(o.status)).length;
  const readyCount = orders.filter((o) => ['READY_FOR_DELIVERY', 'IN_TRANSIT'].includes(o.status)).length;
  const completedCount = orders.filter((o) => o.status === 'DELIVERED').length;
  const pendingCount = orders.filter((o) => ['PLACED', 'PENDING'].includes(o.status)).length;

  const orderColumns = [
    {
      header: t('beneficiary.orders.orderNo'),
      accessor: 'orderNo',
      render: (r) => (
        <span className="portal-text-brand font-semibold">
          {r.orderNo || r._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: t('beneficiary.demands.demandNo'),
      accessor: 'demandId',
      render: (r) => (
        <span className="portal-text-slate font-semibold">
          {r.demandId?.demandNo || r.demandId || '—'}
        </span>
      ),
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiary',
      render: (r) => (
        <div>
          <span className="portal-profile-name font-semibold">
            {r.beneficiaryId?.name || (isHindi ? 'अधिकृत लाभार्थी' : 'Authorized Beneficiary')}
          </span>
          <span className="portal-subtext-muted fs-xs">
            {r.beneficiaryId?.serviceNumber || ''}
          </span>
        </div>
      ),
    },
    {
      header: t('beneficiary.demands.product'),
      accessor: 'product',
      render: (r) => (
        <div className="truncate-max-w-160">
          {r.productId?.name || (isHindi ? 'AFD वाहन/आइटम' : 'AFD Vehicle/Item')}
        </div>
      ),
    },
    {
      header: isHindi ? 'मात्रा' : 'Quantity',
      accessor: 'quantity',
      render: (r) => r.quantity || 1,
    },
    {
      header: isHindi ? 'डीलर' : 'Dealer',
      accessor: 'dealer',
      render: (r) => r.dealerId?.name || t('checkout.summary.authorizedDealerFallback'),
    },
    {
      header: isHindi ? 'डिपो' : 'Depot',
      accessor: 'depot',
      render: (r) => r.depotId?.name || (isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot'),
    },
    {
      header: t('common.amount'),
      accessor: 'totalAmount',
      render: (r) => `₹ ${Number(r.totalAmount || 0).toLocaleString(locale)}`,
    },
    {
      header: t('common.status'),
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: t('common.date'),
      accessor: 'createdAt',
      render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString(locale) : (isHindi ? 'हाल ही में' : 'Recent')),
    },
  ];

  return (
    <div className="dashboard-page urc-dashboard-page pb-3xl">
      <PageHeader
        title={`${t('portals.urc.dashboardTitle')} · ${user?.urc || (isHindi ? 'दिल्ली कैंट स्टेशन URC' : 'Delhi Cantt Station URC')}`}
        subtitle={`${isHindi ? 'प्रभारी अधिकारी:' : 'Officer-in-Charge:'} ${user?.name || (isHindi ? 'यूआरसी अधिकारी' : 'URC Official')} · ${isHindi ? 'स्थानीय स्टेशन डिलीवरी एवं हैंडओवर डेस्क' : 'Local Station Delivery & Handover Desk'}`}
        actions={
          <div className="portal-flex-align-center-gap-sm">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                refetchOrders();
                refetchDemands();
              }}
              disabled={fetchingOrders}
            >
              {fetchingOrders ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {fetchingOrders ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'ऑर्डर सिंक करें' : 'Sync Orders')}
            </Button>
            <Link to="/urc/orders">
              <Button variant="primary" size="sm">
                {isHindi ? `सभी ऑर्डर देखें (${receivedOrdersCount})` : `View All Orders (${receivedOrdersCount})`}
              </Button>
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.urc} />

      {/* 5 SCOPED URC SUMMARY CARDS */}
      <div className="kpi-grid">
        <StatCard
          title={isHindi ? 'प्राप्त ऑर्डर' : 'Received Orders'}
          value={String(receivedOrdersCount)}
          subtext={isHindi ? 'इस यूआरसी को आवंटित' : 'Assigned to this URC'}
          icon={Truck}
          variant="primary"
          onClick={() => navigate('/urc/orders')}
        />
        <StatCard
          title={isHindi ? 'प्रक्रियाधीन' : 'Processing'}
          value={String(processingCount)}
          subtext={isHindi ? 'डीलर आवंटन के अंतर्गत' : 'Under Dealer Allocation'}
          icon={Clock}
          variant="warning"
          onClick={() => navigate('/urc/orders')}
        />
        <StatCard
          title={isHindi ? 'हैंडओवर हेतु तैयार' : 'Ready for Handover'}
          value={String(readyCount)}
          subtext={isHindi ? 'डीलर शोरूम पर' : 'At Dealership Showroom'}
          icon={Package}
          variant="success"
          onClick={() => navigate('/urc/orders')}
        />
        <StatCard
          title={isHindi ? 'पूर्ण ऑर्डर' : 'Completed Orders'}
          value={String(completedCount)}
          subtext={isHindi ? 'लाभार्थी को वितरित' : 'Delivered to Beneficiary'}
          icon={CheckCircle2}
          variant="success"
          onClick={() => navigate('/urc/orders')}
        />
        <StatCard
          title={isHindi ? 'आवंटन लंबित' : 'Pending Allocation'}
          value={String(pendingCount)}
          subtext={isHindi ? 'डीलर कार्रवाई प्रतीक्षित' : 'Awaiting Dealer Action'}
          icon={FileText}
          variant="default"
          onClick={() => navigate('/urc/orders')}
        />
      </div>

      {/* URC ORDER TABLE */}
      <Card
        title={isHindi ? 'स्टेशन ऑर्डर प्रसंस्करण कतार' : 'Station Order Processing Queue'}
        subtitle={isHindi ? 'आपके निर्धारित सीएसडी डिपो से भेजे गए परिचालन सप्लाई ऑर्डर' : 'Operational supply orders routed through your designated CSD Depot'}
        actions={
          <Link to="/urc/orders" className="portal-link-brand font-semibold">
            {isHindi ? 'संपूर्ण ऑर्डर पंजी →' : 'Full Order Registry →'}
          </Link>
        }
      >
        <DataTable
          columns={orderColumns}
          data={orders}
          loading={loading}
          emptyText={isHindi ? 'आपके यूआरसी स्टेशन पर कोई सक्रिय सप्लाई ऑर्डर आवंटित नहीं है।' : 'No active supply orders assigned to your URC station.'}
        />
      </Card>
    </div>
  );
}
