import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, FileText, Truck, CreditCard, PlusCircle, Clock, ArrowRight, AlertCircle, RefreshCw, CheckCircle } from 'lucide-react';

import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Timeline from '../../components/common/Timeline.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetBeneficiaryDashboardQuery } from '../../redux/api/beneficiaryApi.js';
import { useGetOrdersQuery } from '../../redux/api/demandApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { useTranslation } from '../../i18n/index.js';

export function BeneficiaryDashboard() {
  const { t, locale, isHindi } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
    isError: isDashboardError,
    error: dashboardError,
    refetch: refetchDashboard,
  } = useGetBeneficiaryDashboardQuery();

  const {
    data: ordersData,
    isLoading: isOrdersLoading,
  } = useGetOrdersQuery({ limit: 5 });

  const beneficiary = dashboardData?.beneficiary || {};
  const recentDemands = dashboardData?.recentDemands || [];
  const activeOrders = ordersData?.items || [];
  const activeOrder = activeOrders[0];

  const verificationStatus =
    beneficiary.verificationStatus ||
    user?.verificationStatus ||
    user?.status ||
    'PENDING';

  const isPendingApproval =
    verificationStatus === 'PENDING' ||
    verificationStatus === 'Pending' ||
    user?.status === 'Pending';

  const isRejected = verificationStatus === 'REJECTED';

  const demandColumns = [
    {
      header: 'Demand Number',
      accessor: 'demandNo',
      render: (row) => (
        <span className="depot-cell-bold-blue">
          {row.demandNo || row._id?.slice(-8).toUpperCase() || 'DEM-PENDING'}
        </span>
      ),
    },
    {
      header: 'Product',
      accessor: 'product',
      render: (row) => (
        <div className="depot-cell-product-truncate depot-cell-bold-dark">
          {row.productSnapshot?.name || row.productId?.name || row.productName || 'AFD Item'}
        </div>
      ),
    },
    {
      header: 'Dealer',
      accessor: 'dealer',
      render: (row) => (
        <span className="depot-cell-subtext">
          {row.dealerId?.name || row.dealer || 'Authorized Dealer'}
        </span>
      ),
    },
    {
      header: 'Depot',
      accessor: 'depot',
      render: (row) => (
        <span className="depot-cell-subtext">
          {row.depotId?.name || row.depot || 'Regional Depot'}
        </span>
      ),
    },
    {
      header: 'URC',
      accessor: 'urc',
      render: (row) => (
        <span className="depot-cell-subtext">
          {row.urcId?.name || row.urc || 'Station Canteen'}
        </span>
      ),
    },
    {
      header: 'Amount',
      accessor: 'totalAmount',
      render: (row) => (
        <span className="depot-cell-bold-dark font-bold">
          ₹ {Number(row.totalAmount || row.totalPrice || row.netPayable || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      header: 'Payment Status',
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
      header: 'Demand Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      accessor: 'createdAt',
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN') : 'Recent'),
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (row) => (
        <Link
          to={`/beneficiary/demands/${row._id || row.id}`}
          className="btn sm out"
        >
          Detail
        </Link>
      ),
    },
  ];

  if (isDashboardError) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-5 text-red-800 flex items-start gap-4">
          <AlertCircle className="w-6 h-6 flex-shrink-0 text-red-600" />
          <div className="flex-1">
            <h3 className="font-bold text-lg mb-1">Failed to Load Beneficiary Dashboard</h3>
            <p className="text-sm mb-3">{getErrorMessage(dashboardError)}</p>
            <button
              onClick={() => refetchDashboard()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover-bg-bad-strong text-white rounded font-medium text-sm transition"
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page beneficiary-dashboard-page">
      {/* Verification / Approval Alert Banner */}
      {isPendingApproval && (
        <div className="beneficiary-pending-card">
          <div className="beneficiary-pending-icon-circle">
            <Clock size={22} />
          </div>
          <div className="portal-flex-1">
            <div className="portal-flex-center mb-0-5">
              <h3 className="beneficiary-pending-heading">
                {isHindi ? 'लाभार्थी खाता व्यवस्थापक अनुमोदन के लिए लंबित' : 'Beneficiary Account Pending Administrator Approval'}
              </h3>
              {user?.isEmailVerified && (
                <span className="beneficiary-verified-tag">
                  <ShieldCheck size={12} /> {isHindi ? 'ईमेल सत्यापित' : 'Email Verified'}
                </span>
              )}
            </div>
            <p className="beneficiary-pending-desc">
              {isHindi
                ? 'आपका पंजीकरण सीएसडी अधिकारियों द्वारा सत्यापन के अधीन है। आप उत्पाद कैटलॉग और तकनीकी विनिर्देश देख सकते हैं। स्वीकृति के बाद मांग सृजन और पेमेंट गेटवे सक्रिय हो जाएंगे।'
                : 'Your registration is under verification by CSD authorities. You can browse the product catalog and view technical specifications. Demand generation and payment gateway will be enabled upon approval.'}
            </p>
            <div className="portal-flex-center mt-1">
              <Link
                to="/products"
                className="btn btn-sm beneficiary-btn-amber"
              >
                {t('checkout.checkout.browseCatalogue')}
              </Link>
              <Link
                to="/beneficiary/profile"
                className="btn btn-sm out beneficiary-btn-amber-outline"
              >
                {isHindi ? 'प्रोफ़ाइल पूर्ण करें' : 'Complete Profile'} ({dashboardData?.profileCompletion || 0}%)
              </Link>
            </div>
          </div>
        </div>
      )}

      {isRejected && (
        <div className="beneficiary-rejected-card">
          <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-red-800 text-base mb-1">
              {isHindi ? 'खाता पंजीकरण अस्वीकृत' : 'Account Registration Rejected'}
            </h3>
            <p className="text-sm text-red-700 mb-2">
              {beneficiary.verificationRemarks || (isHindi ? 'कृपया अपने अपलोड किए गए दस्तावेज़ों और सेवा विवरण की समीक्षा करें।' : 'Please review your uploaded documents and service credentials.')}
            </p>
            <Link to="/beneficiary/profile" className="btn btn-sm bg-red-600 text-white font-medium">
              {isHindi ? 'प्रोफ़ाइल अपडेट कर पुनः जमा करें' : 'Update Profile & Resubmit'}
            </Link>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="panel welcome-banner mb-3">
        <div className="between align-center flex-wrap gap-2">
          <div className="welcome-meta">
            <span className="eyebrow light">
              {isPendingApproval
                ? (isHindi ? 'रक्षा लाभार्थी (सत्यापन लंबित)' : 'Defence Beneficiary (Pending Verification)')
                : (isHindi ? 'सत्यापित रक्षा लाभार्थी' : 'Verified Defence Beneficiary')}
            </span>
            <h1 className="h2 text-white mb-1">
              {isHindi ? `स्वागत है, ${beneficiary.name || user?.name || 'लाभार्थी'}` : `Welcome, ${beneficiary.name || user?.name || 'Beneficiary'}`}
            </h1>
            <p className="text-white-80 small mb-0">
              {isHindi ? 'सेवा संख्या:' : 'Service No:'} <b>{beneficiary.serviceNumber || user?.serviceNumber || 'N/A'}</b> · {isHindi ? 'रैंक:' : 'Rank:'}{' '}
              <b>{beneficiary.rank || user?.rank || 'Armed Forces'}</b> · {isHindi ? 'श्रेणी:' : 'Category:'}{' '}
              <b>{beneficiary.category || 'DEFENCE'}</b> · {isHindi ? 'स्थिति:' : 'Status:'}{' '}
              <b>{beneficiary.employmentStatus || 'SERVING'}</b>
            </p>
          </div>

          <div className="welcome-actions row gap-1">
            <Link to="/products" className="btn btn-saffron font-bold">
              <PlusCircle size={16} />
              <span>{t('beneficiary.dashboard.newDemand')}</span>
            </Link>
            <Link to="/beneficiary/profile" className="btn out text-white">
              <ShieldCheck size={16} />
              <span>{isHindi ? 'मेरी प्रोफ़ाइल' : 'My Profile'} ({dashboardData?.profileCompletion || 0}%)</span>
            </Link>
          </div>
        </div>

        {/* Live Profile & Category Strip */}
        <div className="eligibility-quick-strip mt-3 pt-2 border-top-white-10 row gap-2 flex-wrap">
          <div className="strip-item small text-white">
            <span className="muted-light">{t('checkout.additionalInfo.payLevel')}:</span> <b>{beneficiary.payLevel || (isHindi ? 'निर्दिष्ट नहीं' : 'Not Specified')}</b>
          </div>
          <div className="strip-item small text-white">
            <span className="muted-light">{t('beneficiary.profile.entitlement') || (isHindi ? 'पात्रता:' : 'Entitlement:')}</span> <b>{beneficiary.entitlement || 'AFD-I / AFD-II'}</b>
          </div>
          <div className="strip-item small text-white">
            <span className="muted-light">{t('checkout.beneficiaryCard.organization')}:</span> <b>{beneficiary.organization || 'Indian Armed Forces'}</b>
          </div>
          <div className="strip-item small text-white">
            <span className="muted-light">{isHindi ? 'पात्र उत्पाद:' : 'Eligible Products:'}</span> <b>{dashboardData?.eligibleProductsCount || 0} {isHindi ? 'आइटम' : 'Items'}</b>
          </div>
          <div className="strip-item small text-green-light row align-center gap-1 font-bold">
            <CheckCircle size={14} />
            <span>{isHindi ? `प्रोफ़ाइल ${dashboardData?.profileCompletion || 0}% पूर्ण` : `Profile ${dashboardData?.profileCompletion || 0}% Complete`}</span>
          </div>
        </div>
      </div>

      <QuickActions actions={DASHBOARD_ACTIONS.beneficiary} />

      {/* Dynamic 6-Card Section 21 KPI Stat Grid */}
      <div className="kpi-grid">
        <StatCard
          title={t('beneficiary.dashboard.activeDemands')}
          value={dashboardData?.totalDemands ?? recentDemands.length}
          subtext={isHindi ? 'कुल दर्ज मांगें' : 'Total raised demands'}
          icon={FileText}
          variant="primary"
          onClick={() => navigate('/beneficiary/demands')}
        />
        <StatCard
          title={isHindi ? 'प्रक्रियाधीन' : 'Processing'}
          value={recentDemands.filter((d) => d.status === 'PROCESSING').length}
          subtext={isHindi ? 'डिपो जांच जारी' : 'Depot scrutinizing'}
          icon={Clock}
          variant="warning"
          onClick={() => navigate('/beneficiary/demands')}
        />
        <StatCard
          title={isHindi ? 'भुगतान लंबित' : 'Payment Pending'}
          value={recentDemands.filter((d) => d.status === 'PAYMENT_PENDING' || d.paymentStatus === 'UNPAID').length}
          subtext={isHindi ? 'भुगतान प्रतीक्षित' : 'Awaiting payment'}
          icon={CreditCard}
          variant="warning"
          onClick={() => navigate('/beneficiary/demands')}
        />
        <StatCard
          title={isHindi ? 'स्वीकृत' : 'Approved'}
          value={recentDemands.filter((d) => ['APPROVED', 'SUPPLY_ORDER_ISSUED'].includes(d.status)).length}
          subtext={isHindi ? 'सप्लाई ऑर्डर / स्वीकृति जारी' : 'Sanction issued'}
          icon={CheckCircle}
          variant="success"
          onClick={() => navigate('/beneficiary/demands')}
        />
        <StatCard
          title={isHindi ? 'अस्वीकृत' : 'Rejected'}
          value={recentDemands.filter((d) => ['REJECTED', 'CANCELLED'].includes(d.status)).length}
          subtext={isHindi ? 'अस्वीकृत या रिफंड' : 'Declined or refund'}
          icon={AlertCircle}
          variant="danger"
          onClick={() => navigate('/beneficiary/demands')}
        />
        <StatCard
          title={isHindi ? 'पूर्ण' : 'Completed'}
          value={activeOrders.filter((o) => o.status === 'DELIVERED').length}
          subtext={isHindi ? 'वितरित / सुपुर्द' : 'Delivered / Handed over'}
          icon={Truck}
          variant="success"
          onClick={() => navigate('/beneficiary/orders')}
        />
      </div>

      {/* Active Order Spotlight */}
      {activeOrder && (
        <Card
          title={`${isHindi ? 'सक्रिय सप्लाई ऑर्डर प्रेषण' : 'Active Supply Order Dispatch'} · ${activeOrder.orderNo || activeOrder._id}`}
          subtitle={isHindi ? 'आवंटित डिपो एवं डीलरशिप' : 'Allocated Depot & Dealership'}
          actions={
            <Link
              to={`/beneficiary/orders/${activeOrder._id || activeOrder.id}`}
              className="link small font-semibold row align-center gap-1"
            >
              <span>{isHindi ? 'पूर्ण ऑर्डर ट्रैकर' : 'Full Order Tracker'}</span>
              <ArrowRight size={14} />
            </Link>
          }
          className="mb-3"
        >
          <div className="active-order-grid">
            <div className="order-details-col">
              <div className="info-kv-list">
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">{isHindi ? 'मांग संदर्भ:' : 'Demand Reference:'}</span>
                  <span className="font-semibold">{activeOrder.demandId?.demandNo || activeOrder.demandId || (isHindi ? 'प्रत्यक्ष' : 'Direct')}</span>
                </div>
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">{isHindi ? 'चेसिस / सीरियल:' : 'Chassis / Serial:'}</span>
                  <span className="font-mono font-semibold">{activeOrder.chassisNumber || (isHindi ? 'आवंटन जारी' : 'In Allocation')}</span>
                </div>
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">{isHindi ? 'इंजन संख्या:' : 'Engine Number:'}</span>
                  <span className="font-mono font-semibold">{activeOrder.engineNumber || (isHindi ? 'आवंटन जारी' : 'In Allocation')}</span>
                </div>
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">{isHindi ? 'ऑर्डर राशि:' : 'Order Amount:'}</span>
                  <span className="font-bold text-brand">₹ {(activeOrder.amount || 0).toLocaleString(locale)}</span>
                </div>
                <div className="kv-row between small py-1">
                  <span className="muted">{isHindi ? 'ऑर्डर स्थिति:' : 'Order Status:'}</span>
                  <StatusBadge status={activeOrder.status} />
                </div>
              </div>
            </div>

            <div className="order-timeline-col">
              <h4 className="small font-semibold mb-2">{isHindi ? 'डिलीवरी माइलस्टोन समयरेखा' : 'Delivery Milestone Timeline'}</h4>
              <Timeline
                items={[
                  {
                    step: isHindi ? 'सप्लाई ऑर्डर स्वीकृत' : 'Supply Order Sanctioned',
                    date: new Date(activeOrder.createdAt).toLocaleDateString(locale),
                    status: 'completed',
                    note: isHindi ? 'सीएसडी डिपो द्वारा ऑर्डर स्वीकृत' : 'Order sanctioned by CSD Depot',
                  },
                  {
                    step: isHindi ? 'फ़ैक्टरी प्रेषण / मार्ग में' : 'Factory Dispatch / In Transit',
                    date: activeOrder.status === 'DELIVERED' ? (isHindi ? 'पूर्ण' : 'Completed') : (isHindi ? 'प्रगति पर' : 'In Progress'),
                    status: activeOrder.status === 'DELIVERED' ? 'completed' : 'current',
                    note: isHindi ? 'OEM निर्माण संयंत्र से पारगमन' : 'Transit from OEM manufacturing plant',
                  },
                  {
                    step: isHindi ? 'डीलर द्वारा भौतिक डिलीवरी' : 'Physical Dealer Delivery',
                    date: activeOrder.deliveredAt ? new Date(activeOrder.deliveredAt).toLocaleDateString(locale) : (isHindi ? 'निर्धारित' : 'Scheduled'),
                    status: activeOrder.status === 'DELIVERED' ? 'completed' : 'pending',
                    note: isHindi ? 'वाहन निरीक्षण एवं चाबी हस्तांतरण' : 'Vehicle inspection & key handover',
                  },
                ]}
              />
            </div>
          </div>
        </Card>
      )}

      {/* Live Recent Demands Table */}
      <Card
        title={t('beneficiary.dashboard.recentDemands')}
        subtitle={isHindi ? 'सीएसडी क्षेत्रीय डिपो को भेजे गए आवेदनों की लाइव ट्रैकिंग' : 'Live tracking of applications submitted to CSD Regional Depots'}
        actions={
          <Link to="/beneficiary/demands" className="link small font-semibold">
            {isHindi ? 'सभी मांगें देखें' : 'View All Demands'} ({dashboardData?.totalDemands ?? 0})
          </Link>
        }
        className="mb-3"
      >
        <DataTable
          columns={demandColumns}
          data={recentDemands}
          loading={isDashboardLoading}
          emptyTitle={isHindi ? 'अभी कोई मांग नहीं बनाई गई है' : 'No demands created yet'}
          emptyText={isHindi ? 'वाहन या उपकरण चुनने और मांग दर्ज करने के लिए हमारा कैटलॉग देखें।' : 'Browse our catalogue to select a vehicle or appliance and initiate your demand.'}
        />
      </Card>
    </div>
  );
}

export default BeneficiaryDashboard;
