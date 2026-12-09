import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, CreditCard, CheckCircle2, Clock, XCircle, FileCheck, Package, History, AlertCircle, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetDemandsQuery, useGetOrdersQuery } from '../../redux/api/demandApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DepotDashboard() {
  const { t, locale, isHindi } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  // RTK Query: Scoped server data with cache tags
  const {
    data: demandsData,
    isLoading: loadingDemands,
    isFetching: fetchingDemands,
    refetch: refetchDemands,
  } = useGetDemandsQuery();

  const {
    data: ordersData,
    isLoading: loadingOrders,
    refetch: refetchOrders,
  } = useGetOrdersQuery();

  const demands = Array.isArray(demandsData?.items)
    ? demandsData.items
    : Array.isArray(demandsData)
    ? demandsData
    : [];

  const orders = Array.isArray(ordersData?.items)
    ? ordersData.items
    : Array.isArray(ordersData)
    ? ordersData
    : [];

  const loading = loadingDemands || loadingOrders;

  // 10 Section 16 Scoped Metrics
  const newDemandsCount = demands.filter((d) => d.status === 'CREATED').length;
  const processingCount = demands.filter((d) => d.status === 'PROCESSING').length;
  const paymentPendingCount = demands.filter((d) => d.status === 'PAYMENT_PENDING' || d.paymentStatus === 'UNPAID').length;
  const paymentVerificationCount = demands.filter((d) => d.status === 'PAID' || d.paymentStatus === 'PAID').length;
  const purchaseHistoryCount = demands.filter((d) => d.previousPurchase?.hasPurchased).length;
  const documentsPendingCount = demands.filter((d) => !d.documents || d.documents.length === 0).length;
  const approvalPendingCount = demands.filter((d) => ['PROCESSING', 'PAID'].includes(d.status)).length;
  const approvedCount = demands.filter((d) => ['APPROVED', 'SUPPLY_ORDER_ISSUED'].includes(d.status)).length;
  const rejectedCount = demands.filter((d) => ['REJECTED', 'CANCELLED'].includes(d.status)).length;
  const completedCount = orders.filter((o) => o.status === 'DELIVERED').length;

  const totalDemandsCount = demands.length;
  const totalValueNum = demands.reduce(
    (acc, d) => acc + Number(d.totalAmount || d.unitPrice || 0),
    0
  );

  const totalValueFormatted =
    totalValueNum >= 10000000
      ? `₹ ${(totalValueNum / 10000000).toFixed(2)} ${isHindi ? 'करोड़' : 'Cr'}`
      : totalValueNum >= 100000
      ? `₹ ${(totalValueNum / 100000).toFixed(2)} ${isHindi ? 'लाख' : 'L'}`
      : `₹ ${totalValueNum.toLocaleString(locale)}`;

  const depotTitle =
    user?.depot ||
    user?.depotName ||
    demands[0]?.depotId?.name ||
    (isHindi ? 'दिल्ली क्षेत्रीय डिपो' : 'Delhi Regional Depot');

  const demandColumns = [
    {
      header: t('beneficiary.demands.demandNo'),
      accessor: 'demandNo',
      render: (row) => (
        <span className="depot-cell-bold-blue">
          {row.demandNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiary',
      render: (row) => (
        <div>
          <span className="depot-cell-bold-dark">
            {row.beneficiaryId?.name || row.productSnapshot?.dealerRefName || (isHindi ? 'लाभार्थी' : 'Beneficiary')}
          </span>
          <span className="depot-cell-subtext">
            {row.beneficiaryId?.serviceNumber || row.beneficiaryId?.rank || ''}
          </span>
        </div>
      ),
    },
    {
      header: t('beneficiary.demands.product'),
      accessor: 'product',
      render: (row) => (
        <div className="depot-cell-product-truncate">
          {row.productSnapshot?.name || row.productId?.name || (isHindi ? 'AFD वाहन/आइटम' : 'AFD Vehicle/Item')}
        </div>
      ),
    },
    {
      header: isHindi ? 'डीलर' : 'Dealer',
      accessor: 'dealer',
      render: (row) => row.dealerId?.name || row.productSnapshot?.dealerRefName || t('checkout.summary.authorizedDealerFallback'),
    },
    {
      header: t('beneficiary.demands.amount'),
      accessor: 'totalAmount',
      render: (row) => `₹ ${Number(row.totalAmount || 0).toLocaleString(locale)}`,
    },
    {
      header: t('beneficiary.demands.payment'),
      accessor: 'paymentStatus',
      render: (row) => (
        <span
          className={`depot-pill-payment ${row.paymentStatus === 'PAID' ? 'depot-pill-paid' : 'depot-pill-unpaid'}`}
        >
          {row.paymentStatus || 'UNPAID'}
        </span>
      ),
    },
    {
      header: t('beneficiary.demands.status'),
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: t('common.date'),
      accessor: 'createdAt',
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString(locale) : (isHindi ? 'आज' : 'Today')),
    },
    {
      header: t('common.actions'),
      accessor: '_id',
      render: (row) => (
        <Link to="/depot/demands" className="depot-link-action">
          <Button variant="outline" size="sm">
            {isHindi ? 'प्रोसेस करें' : 'Process'}
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="dashboard-page depot-dashboard-page depot-page-pad">
      <PageHeader
        title={`${t('portals.depot.dashboardTitle')} · ${depotTitle}`}
        actions={
          <div className="portal-flex-center">
            <Link to="/depot/demands">
              <Button variant="primary" size="sm">
                {isHindi ? `मांग कतार खोलें (${totalDemandsCount})` : `Open Demand Queue (${totalDemandsCount})`}
              </Button>
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.depot} />

      {/* 10 SCOPED DEPOT SUMMARY CARDS */}
      <div className="dashboard-section">
        <h3 className="dashboard-section-title">
          {isHindi ? 'डिपो मांग स्वीकृति एवं सत्यापन चरण' : 'Depot Demand Sanction & Verification Stages'}
        </h3>
        <div className="kpi-grid">
          <StatCard
            title={isHindi ? 'नई मांगें' : 'New Demands'}
            value={String(newDemandsCount)}
            subtext={isHindi ? 'नव-दर्ज' : 'Freshly raised'}
            icon={FileText}
            variant="default"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'प्रक्रियाधीन' : 'Processing'}
            value={String(processingCount)}
            subtext={isHindi ? 'डिपो समीक्षाधीन' : 'Under Depot Review'}
            icon={Clock}
            variant="primary"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'भुगतान लंबित' : 'Payment Pending'}
            value={String(paymentPendingCount)}
            subtext={isHindi ? 'UTR / ऑनलाइन भुगतान प्रतीक्षित' : 'Awaiting UTR / Online Pay'}
            icon={CreditCard}
            variant="warning"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'भुगतान सत्यापन' : 'Payment Verification'}
            value={String(paymentVerificationCount)}
            subtext={isHindi ? 'ट्रेज़री मिलान' : 'Treasury reconciliation'}
            icon={FileCheck}
            variant="primary"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'खरीद इतिहास जांच' : 'History Verification'}
            value={String(purchaseHistoryCount)}
            subtext={isHindi ? 'पूर्व खरीद जांच' : 'Prior purchase scrutiny'}
            icon={History}
            variant="default"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'दस्तावेज़ लंबित' : 'Documents Pending'}
            value={String(documentsPendingCount)}
            subtext={isHindi ? 'संलग्नक प्रतीक्षित' : 'Awaiting attachments'}
            icon={AlertCircle}
            variant="warning"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'अनुमोदन लंबित' : 'Approval Pending'}
            value={String(approvalPendingCount)}
            subtext={isHindi ? 'हस्ताक्षर हेतु तैयार' : 'Ready for sign-off'}
            icon={CheckCircle2}
            variant="warning"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'स्वीकृत मांगें' : 'Approved Demands'}
            value={String(approvedCount)}
            subtext={isHindi ? 'स्वीकृत ऑर्डर' : 'Sanctioned orders'}
            icon={CheckCircle2}
            variant="success"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'अस्वीकृत मांगें' : 'Rejected Demands'}
            value={String(rejectedCount)}
            subtext={isHindi ? 'अमान्य अनुरोध' : 'Non-compliant requests'}
            icon={XCircle}
            variant="danger"
            onClick={() => navigate('/depot/demands')}
          />
          <StatCard
            title={isHindi ? 'पूर्ण ऑर्डर' : 'Completed Orders'}
            value={String(completedCount)}
            subtext={isHindi ? 'वाहन सुपुर्द' : 'Vehicle handed over'}
            icon={Package}
            variant="success"
            onClick={() => navigate('/depot/orders')}
          />
        </div>
      </div>

      {/* REAL-TIME SCOPED DEMAND TABLE */}
      <Card
        title={isHindi ? 'सक्रिय डिपो प्रसंस्करण कतार' : 'Active Depot Processing Queue'}
        subtitle={isHindi ? 'आपके डिपो स्टेशन को आवंटित क्षेत्राधिकार मांग अभिलेख' : 'Jurisdictional demand records assigned to your depot station'}
        actions={
          <Link to="/depot/demands" className="depot-link-action">
            {isHindi ? 'पूरी कतार खोलें →' : 'Open Complete Queue →'}
          </Link>
        }
      >
        <DataTable
          columns={demandColumns}
          data={demands.slice(0, 8)}
          loading={loading}
          emptyText={isHindi ? 'आपके डिपो स्टेशन पर कोई लंबित मांग नहीं है।' : 'No demands pending at your depot station.'}
        />
      </Card>
    </div>
  );
}
