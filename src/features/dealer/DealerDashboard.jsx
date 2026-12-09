import React, { useState, useMemo } from 'react';
import { API_ORIGIN } from '../../config/env.js';
import { useNavigate } from 'react-router-dom';
import { Truck, CheckCircle2, FileCheck, ShieldCheck, Clock, AlertTriangle, FileText, Eye, Check, X, Phone, Mail, MapPin, RefreshCw, Palette } from 'lucide-react';
import DocumentPreviewModal from '../../components/common/DocumentPreviewModal.jsx';

import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetDemandsQuery, useGetOrdersQuery, useDealerVerifyDemandMutation, useUpdateOrderStatusMutation } from '../../redux/api/demandApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DealerDashboard() {
  const { isHindi, locale } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Active view tab: 'verification' (Demands) or 'handover' (Orders)
  const [activeTab, setActiveTab] = useState('verification');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected demand for verification modal
  const [verifyingDemand, setVerifyingDemand] = useState(null);
  const [chassisNo, setChassisNo] = useState('');
  const [engineNo, setEngineNo] = useState('');
  const [deliveryDays, setDeliveryDays] = useState(15);
  const [remarks, setRemarks] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Selected order for vehicle handover modal
  const [handoverOrder, setHandoverOrder] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [handoverNotes, setHandoverNotes] = useState('');

  // RTK Query calls
  const {
    data: demandsData,
    isLoading: loadingDemands,
    isFetching: fetchingDemands,
    refetch: refetchDemands
  } = useGetDemandsQuery();

  const {
    data: ordersData,
    isLoading: loadingOrders,
    isFetching: fetchingOrders,
    refetch: refetchOrders
  } = useGetOrdersQuery();

  const [dealerVerifyDemand, { isLoading: isSubmittingVerification }] =
    useDealerVerifyDemandMutation();

  const [updateOrderStatus, { isLoading: isSubmittingHandover }] =
    useUpdateOrderStatusMutation();

  const demands = demandsData?.items || [];
  const orders = ordersData?.items || [];

  // Dealership info
  const dealerInfo = user?.dealer || {
    name: user?.dealershipName || 'SUPREME MOBILES PVT. LTD.- HISAR',
    code: user?.dealerCode || 'DLR-SUPREME-HSR',
    city: 'Hisar',
    state: 'HARYANA',
    address: 'Delhi Road, Near Model Town, Hisar, Haryana - 125001',
    phone: user?.mobile || '+91 98120 12345',
    email: user?.email || 'csd@suprememobileshisar.com'
  };

  // KPIs
  const pendingCount = demands.filter(
    (d) =>
      !d.dealerVerification?.status ||
      d.dealerVerification?.status === 'PENDING' ||
      d.status === 'CREATED'
  ).length;

  const verifiedCount = demands.filter(
    (d) => d.dealerVerification?.status === 'VERIFIED'
  ).length;

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
  ).length;

  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;

  // Filtered demands for Verification Desk
  const filteredDemands = useMemo(() => {
    return demands.filter((d) => {
      const matchSearch =
        !searchQuery ||
        d.demandNo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.productSnapshot?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.beneficiaryId?.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.beneficiaryId?.serviceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.userId?.name?.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchSearch) return false;

      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'PENDING') {
        return (
          !d.dealerVerification?.status ||
          d.dealerVerification?.status === 'PENDING' ||
          d.status === 'CREATED'
        );
      }
      if (statusFilter === 'VERIFIED') {
        return d.dealerVerification?.status === 'VERIFIED';
      }
      if (statusFilter === 'REJECTED') {
        return (
          d.dealerVerification?.status === 'REJECTED' || d.status === 'REJECTED'
        );
      }
      return true;
    });
  }, [demands, statusFilter, searchQuery]);

  // Open verification modal
  const handleOpenVerify = (demand) => {
    setVerifyingDemand(demand);
    setChassisNo(demand.dealerVerification?.chassisNo || '');
    setEngineNo(demand.dealerVerification?.engineNo || '');
    setDeliveryDays(demand.dealerVerification?.estimatedDeliveryDays || 15);
    setRemarks(
      demand.dealerVerification?.remarks ||
        (isHindi
          ? 'उपलब्धता प्रमाणपत्र और डीलर मूल्य का शोरूम कोटा के अनुसार सत्यापन किया गया।'
          : 'Availability certificate and dealer price verified against showroom quota.')
    );
  };

  // Execute verification
  const handlePerformVerification = async (decision) => {
    if (!verifyingDemand) return;

    if (decision === 'VERIFIED' && !chassisNo.trim()) {
      alert(
        isHindi
          ? 'उपलब्धता की पुष्टि करने से पहले कृपया चेसिस / VIN आवंटन संख्या दर्ज करें।'
          : 'Please provide a Chassis / VIN allocation number before confirming availability.'
      );
      return;
    }

    try {
      await dealerVerifyDemand({
        id: verifyingDemand._id || verifyingDemand.id,
        status: decision,
        remarks: remarks.trim(),
        chassisNo: chassisNo.trim(),
        engineNo: engineNo.trim(),
        estimatedDeliveryDays: Number(deliveryDays) || 15
      }).unwrap();

      setFeedbackMsg({
        type: decision === 'VERIFIED' ? 'success' : 'warning',
        text:
          decision === 'VERIFIED'
            ? (isHindi
                ? `मांग ${verifyingDemand.demandNo} सत्यापित! उपलब्धता की पुष्टि हुई और चेसिस आवंटित किया गया। लाभार्थी अब भुगतान पूरा कर सकते हैं।`
                : `Demand ${verifyingDemand.demandNo} verified! Availability confirmed & Chassis allocated. Beneficiary may now complete payment.`)
            : (isHindi
                ? `मांग ${verifyingDemand.demandNo} अस्वीकृत / विसंगति दर्ज की गई।`
                : `Demand ${verifyingDemand.demandNo} marked as Rejected/Discrepancy reported.`)
      });

      setVerifyingDemand(null);
      refetchDemands();
    } catch (err) {
      alert(err?.data?.message || err?.message || (isHindi ? 'मांग सत्यापित करने में विफल' : 'Failed to verify demand'));
    }
  };

  // Handover order
  const handlePerformHandover = async () => {
    if (!handoverOrder) return;

    try {
      await updateOrderStatus({
        id: handoverOrder._id || handoverOrder.id,
        status: 'DELIVERED',
        note:
          handoverNotes ||
          (isHindi
            ? 'मूल सीएसडी स्मार्ट कार्ड सत्यापन के बाद शोरूम में लाभार्थी को वाहन भौतिक रूप से सौंप दिया गया।'
            : 'Vehicle physically handed over to beneficiary at showroom after original CSD Smart Card verification.')
      }).unwrap();

      setFeedbackMsg({
        type: 'success',
        text: isHindi
          ? `ऑर्डर ${handoverOrder.orderNo || handoverOrder.id} के लिए वाहन हैंडओवर पूरा हुआ। गेटपास की पुष्टि हुई।`
          : `Vehicle handover completed for order ${handoverOrder.orderNo || handoverOrder.id}. Gatepass confirmed.`
      });

      setHandoverOrder(null);
      refetchOrders();
    } catch (err) {
      alert(err?.data?.message || err?.message || (isHindi ? 'ऑर्डर स्थिति अपडेट करने में विफल' : 'Failed to update order status'));
    }
  };

  // Format currency
  const inr = (n) => (n ? `₹${Number(n).toLocaleString(locale)}` : '₹0');

  // Find availability certificate document
  const getAvailabilityCertDoc = (d) => {
    if (!d?.documents || !Array.isArray(d.documents)) return null;
    return d.documents.find((doc) => doc.type === 'availability_cert');
  };

  // Columns for Demand Verification Table
  const demandColumns = [
    {
      header: isHindi ? 'मांग संख्या व दिनांक' : 'Demand No. & Date',
      accessor: 'demandNo',
      render: (r) => (
        <div>
          <span className="font-semibold text-brand block">{r.demandNo}</span>
          <span className="micro muted">
            {r.createdAt ? new Date(r.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
          </span>
        </div>
      )
    },
    {
      header: isHindi ? 'लाभार्थी ग्राहक' : 'Beneficiary Customer',
      accessor: 'beneficiaryId',
      render: (r) => {
        const b = r.beneficiaryId || {};
        const u = r.userId || {};
        return (
          <div>
            <span className="font-semibold block text-navy">
              {b.fullName || u.name || (isHindi ? 'सीएसडी लाभार्थी' : 'CSD Beneficiary')}
            </span>
            <div className="row gap-0-5 align-center mt-0-25 flex-nowrap">
              {b.serviceNumber && (
                <span className="badge micro neutral font-mono whitespace-nowrap">{b.serviceNumber}</span>
              )}
              {b.rank && <span className="micro muted whitespace-nowrap">{b.rank}</span>}
            </div>
            {(b.mobile || u.mobile) && (
              <span className="micro text-brand mt-0-25 ic-inline">
                <Phone size={12} /> {b.mobile || u.mobile}
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: isHindi ? 'आवंटित वाहन / मॉडल' : 'Allotted Vehicle / Model',
      accessor: 'productSnapshot',
      render: (r) => {
        const p = r.productSnapshot || r.productId || {};
        return (
          <div className="dealer-product-cell">
            <span className="font-medium small block text-line-height-tight">
              {p.name || (isHindi ? 'वाहन' : 'Vehicle')}
            </span>
            <div className="row gap-0-5 align-center mt-0-25 flex-nowrap">
              <span className="micro muted font-mono whitespace-nowrap">SKU: {p.sku || 'CSD-SKU'}</span>
              {r.selectedColor && (
                <span className="badge micro info whitespace-nowrap ic-inline"><Palette size={12} /> {r.selectedColor}</span>
              )}
            </div>
          </div>
        );
      }
    },
    {
      header: isHindi ? 'डीलर उद्धृत मूल्य' : 'Dealer Quoted Price',
      accessor: 'dealerPrice',
      render: (r) => {
        const price = r.dealerPrice || r.totalAmount || 0;
        return (
          <div>
            <span className="font-bold text-navy block font-mono">
              {inr(price)}
            </span>
            <span className="micro text-success font-semibold ic-inline">
              <CheckCircle2 size={12} /> {isHindi ? 'सीएसडी कोटा के अनुरूप' : 'Matches CSD Quota'}
            </span>
          </div>
        );
      }
    },
    {
      header: isHindi ? 'उपलब्धता प्रमाणपत्र' : 'Availability Cert.',
      accessor: 'documents',
      render: (r) => {
        const cert = getAvailabilityCertDoc(r);
        if (!cert) {
          return <span className="micro muted italic">{isHindi ? 'संलग्न नहीं' : 'Not attached'}</span>;
        }

        return (
          <button
            type="button"
            onClick={() => setPreviewDoc(cert)}
            className="btn xs out text-brand cursor-pointer"
            title={isHindi ? 'पोर्टल में अपलोड किया गया उपलब्धता प्रमाणपत्र देखें' : 'Inspect uploaded Availability Certificate in portal'}
          >
            <FileText size={13} />
            <span>{isHindi ? 'प्रमाणपत्र देखें' : 'View Cert'}</span>
            <Eye size={11} />
          </button>
        );
      }
    },
    {
      header: isHindi ? 'सत्यापन स्थिति' : 'Verification Status',
      accessor: 'dealerVerification',
      render: (r) => {
        const v = r.dealerVerification?.status || (r.status === 'CREATED' ? 'PENDING' : r.status);
        if (v === 'VERIFIED') {
          return (
            <div>
              <span className="badge sm success font-semibold">
                <CheckCircle2 size={13} />
                <span>{isHindi ? 'सत्यापित' : 'Verified'}</span>
              </span>
              {r.dealerVerification?.chassisNo && (
                <span className="micro muted font-mono block mt-0-25">
                  VIN: {r.dealerVerification.chassisNo}
                </span>
              )}
            </div>
          );
        }
        if (v === 'REJECTED') {
          return (
            <span className="badge sm danger font-semibold">
              <X size={13} />
              <span>{isHindi ? 'अस्वीकृत' : 'Rejected'}</span>
            </span>
          );
        }
        return (
          <span className="badge sm warning font-semibold">
            <Clock size={13} />
            <span>{isHindi ? 'सत्यापन लंबित' : 'Pending Verification'}</span>
          </span>
        );
      }
    },
    {
      header: isHindi ? 'शोरूम कार्रवाई' : 'Showroom Action',
      accessor: '_id',
      render: (r) => {
        const isPending =
          !r.dealerVerification?.status ||
          r.dealerVerification?.status === 'PENDING' ||
          r.status === 'CREATED';

        return isPending ? (
          <Button
            size="sm"
            variant="primary"
            icon={FileCheck}
            onClick={() => handleOpenVerify(r)}
          >
            {isHindi ? 'सत्यापित व आवंटित करें' : 'Verify & Allocate'}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            icon={Eye}
            onClick={() => handleOpenVerify(r)}
          >
            {isHindi ? 'विवरण देखें' : 'View Details'}
          </Button>
        );
      }
    }
  ];

  // Columns for Orders (Handover) Table
  const orderColumns = [
    {
      header: isHindi ? 'सप्लाई ऑर्डर संख्या' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => <span className="font-semibold text-brand font-mono">{r.orderNo || r.id}</span>
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.beneficiaryName || r.userId?.name || (isHindi ? 'लाभार्थी' : 'Beneficiary')}</span>
          <span className="micro muted">{r.serviceNumber}</span>
        </div>
      )
    },
    {
      header: isHindi ? 'वाहन मॉडल' : 'Vehicle Model',
      accessor: 'items',
      render: (r) => {
        const item = r.items?.[0] || {};
        return <span>{item.name || r.productName || (isHindi ? 'आवंटित वाहन' : 'Allocated Vehicle')}</span>;
      }
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />
    },
    {
      header: isHindi ? 'शोरूम हैंडओवर' : 'Showroom Handover',
      accessor: '_id',
      render: (r) =>
        r.status === 'DELIVERED' ? (
          <span className="small text-green font-semibold ic-inline"><CheckCircle2 size={14} /> {isHindi ? 'सौंप दिया गया' : 'Handed Over'}</span>
        ) : (
          <Button
            size="sm"
            variant="primary"
            icon={Check}
            onClick={() => setHandoverOrder(r)}
          >
            {isHindi ? 'हैंडओवर चिह्नित करें' : 'Mark Handed Over'}
          </Button>
        )
    }
  ];

  return (
    <div className="dashboard-page dealer-dashboard-page">
      {/* Dealership Operations Header */}
      <div className="dealer-header-card panel mb-3 p-3">
        <div className="between align-start flex-wrap gap-2">
          <div>
            <div className="row align-center gap-1 mb-1">
              <span className="badge primary font-bold">{isHindi ? 'आधिकारिक सीएसडी डीलरशिप डेस्क' : 'OFFICIAL CSD DEALERSHIP DESK'}</span>
              <span className="badge neutral font-mono">{dealerInfo.code}</span>
            </div>
            <h1 className="h2 font-bold text-navy mb-0-5">{dealerInfo.name}</h1>
            <div className="row gap-2 flex-wrap text-muted small mt-1">
              <span className="row align-center gap-0-5">
                <MapPin size={15} className="text-saffron" />
                {dealerInfo.address}
              </span>
              <span className="row align-center gap-0-5">
                <Phone size={15} className="text-brand" />
                {dealerInfo.phone}
              </span>
              <span className="row align-center gap-0-5">
                <Mail size={15} className="text-brand" />
                {dealerInfo.email}
              </span>
            </div>
          </div>

          <div className="dealer-header-actions row gap-1 align-center">
            <button
              type="button"
              className="btn sm out"
              onClick={() => {
                refetchDemands();
                refetchOrders();
              }}
              disabled={fetchingDemands || fetchingOrders}
            >
              {fetchingDemands || fetchingOrders ? <Loader variant="inline" size="sm" /> : <RefreshCw size={14} />}
              <span>{isHindi ? 'पोर्टल सिंक करें' : 'Sync Portal'}</span>
            </button>
            <div className="badge success px-3 py-1 font-semibold text-center ic-inline">
              <CheckCircle2 size={14} /> {isHindi ? 'नोडल अधिकारी सक्रिय' : 'Nodal Officer Active'}
            </div>
          </div>
        </div>
      </div>

      <QuickActions actions={DASHBOARD_ACTIONS.dealer} />

      {/* Alert toast if action taken */}
      {feedbackMsg && (
        <div
          className={`alert-banner ${feedbackMsg.type} mb-3 row align-center gap-1 small`}
          role="alert"
        >
          <CheckCircle2 size={18} />
          <span className="flex-1">{feedbackMsg.text}</span>
          <button
            type="button"
            className="circle text-muted"
            onClick={() => setFeedbackMsg(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <StatCard
          title={isHindi ? 'लंबित मांग सत्यापन' : 'Pending Demand Verification'}
          value={isHindi ? `${pendingCount} मांगें` : `${pendingCount} Demands`}
          subtext={isHindi ? 'उपलब्धता और मूल्य हस्ताक्षर आवश्यक' : 'Requires Availability & Price Sign-off'}
          icon={Clock}
          variant="warning"
          onClick={() => {
            setActiveTab('verification');
            setStatusFilter('PENDING');
          }}
        />
        <StatCard
          title={isHindi ? 'सत्यापित व आवंटित' : 'Verified & Allocated'}
          value={isHindi ? `${verifiedCount} मांगें` : `${verifiedCount} Demands`}
          subtext={isHindi ? 'लाभार्थी भुगतान की प्रतीक्षा' : 'Awaiting Beneficiary Payment'}
          icon={CheckCircle2}
          variant="success"
          onClick={() => {
            setActiveTab('verification');
            setStatusFilter('VERIFIED');
          }}
        />
        <StatCard
          title={isHindi ? 'सक्रिय शोरूम डिलीवरी' : 'Active Showroom Deliveries'}
          value={isHindi ? `${activeOrdersCount} वाहन` : `${activeOrdersCount} Vehicles`}
          subtext={isHindi ? 'पहुंचे / स्टॉकयार्ड में' : 'Arrived / In Stockyard'}
          icon={Truck}
          variant="primary"
          onClick={() => setActiveTab('handover')}
        />
        <StatCard
          title={isHindi ? 'पूर्ण हैंडओवर' : 'Completed Handover'}
          value={isHindi ? `${deliveredCount} वाहन` : `${deliveredCount} Vehicles`}
          subtext={isHindi ? 'गेटपास मुहर लगी व प्रेषित' : 'Gatepass Stamped & Dispatched'}
          icon={ShieldCheck}
          variant="default"
          onClick={() => setActiveTab('handover')}
        />
      </div>

      {/* Main Operations Tabs */}
      <div className="portal-tabs-nav mb-3">
        <button
          type="button"
          className={`portal-tab-btn ${activeTab === 'verification' ? 'active' : ''}`}
          onClick={() => setActiveTab('verification')}
        >
          <FileCheck className="w-4 h-4" />
          <span>{isHindi ? `मांग सत्यापन डेस्क (${pendingCount} कार्रवाई आवश्यक)` : `Demand Verification Desk (${pendingCount} Action Required)`}</span>
        </button>
        <button
          type="button"
          className={`portal-tab-btn ${activeTab === 'handover' ? 'active' : ''}`}
          onClick={() => setActiveTab('handover')}
        >
          <Truck className="w-4 h-4" />
          <span>{isHindi ? `शोरूम वाहन हैंडओवर और गेटपास (${orders.length} ऑर्डर)` : `Showroom Vehicle Handover & Gatepass (${orders.length} Orders)`}</span>
        </button>
      </div>

      {/* VIEW 1: DEMAND VERIFICATION DESK */}
      {activeTab === 'verification' && (
        <Card
          title={isHindi ? 'मांग सत्यापन एवं उपलब्धता प्रमाणपत्र डेस्क' : 'Demand Verification & Availability Certificate Desk'}
          subtitle={
            isHindi
              ? 'लाभार्थी खरीद अनुरोधों की समीक्षा करें, शोरूम उद्धृत मूल्य सत्यापित करें, उपलब्धता प्रमाणपत्र जांचें और चेसिस VIN नंबर आवंटित करें।'
              : 'Review beneficiary purchase requests, verify showroom quoted prices, check Availability Certificates, and allocate chassis VIN numbers.'
          }
          actions={
            <div className="row gap-1 align-center flex-wrap">
              {/* Filter chips */}
              <div className="chips row gap-0-5 m-0">
                <button
                  type="button"
                  className={`fchip ${statusFilter === 'ALL' ? 'active font-bold' : ''}`}
                  onClick={() => setStatusFilter('ALL')}
                >
                  {isHindi ? `सभी (${demands.length})` : `All (${demands.length})`}
                </button>
                <button
                  type="button"
                  className={`fchip ${statusFilter === 'PENDING' ? 'active font-bold' : ''}`}
                  onClick={() => setStatusFilter('PENDING')}
                >
                  {isHindi ? `कार्रवाई लंबित (${pendingCount})` : `Pending Action (${pendingCount})`}
                </button>
                <button
                  type="button"
                  className={`fchip ${statusFilter === 'VERIFIED' ? 'active font-bold' : ''}`}
                  onClick={() => setStatusFilter('VERIFIED')}
                >
                  {isHindi ? `सत्यापित (${verifiedCount})` : `Verified (${verifiedCount})`}
                </button>
                <button
                  type="button"
                  className={`fchip ${statusFilter === 'REJECTED' ? 'active font-bold' : ''}`}
                  onClick={() => setStatusFilter('REJECTED')}
                >
                  {isHindi ? 'अस्वीकृत' : 'Rejected'}
                </button>
              </div>

              {/* Search */}
              <div className="search-wrap search-wrap-min">
                <input
                  type="text"
                  placeholder={isHindi ? 'मांग या अधिकारी खोजें...' : 'Search Demand or Officer...'}
                  className="form-control"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          }
        >
          <DataTable
            columns={demandColumns}
            data={filteredDemands}
            loading={loadingDemands}
            emptyMessage={
              <div className="p-4 text-center">
                <CheckCircle2 size={40} className="text-success mb-1 text-center-auto-m" />
                <h3 className="h4 font-bold">{isHindi ? 'इस श्रेणी में कोई मांग नहीं' : 'No Demands in This Category'}</h3>
                <p className="text-muted small">
                  {isHindi
                    ? 'जब कोई रक्षा लाभार्थी चेकआउट में आपकी डीलरशिप चुनता है, तो उनकी मांग और उपलब्धता प्रमाणपत्र सत्यापन के लिए यहां दिखाई देंगे।'
                    : 'When a defence beneficiary selects your dealership at checkout, their demand and availability certificate will appear here for verification.'}
                </p>
              </div>
            }
          />
        </Card>
      )}

      {/* VIEW 2: VEHICLE HANDOVER DESK */}
      {activeTab === 'handover' && (
        <Card
          title={isHindi ? 'वाहन हैंडओवर एवं गेटपास कतार' : 'Vehicle Handover & Gatepass Queue'}
          subtitle={isHindi ? 'वाहन के भौतिक हस्तांतरण से पहले लाभार्थी की पहचान और सीएसडी सप्लाई ऑर्डर सत्यापित करें' : 'Verify beneficiary identity and CSD supply order before physical release of the vehicle'}
        >
          <DataTable
            columns={orderColumns}
            data={orders}
            loading={loadingOrders}
            emptyMessage={
              <div className="p-4 text-center">
                <Truck size={40} className="text-muted mb-1 text-center-auto-m" />
                <h3 className="h4 font-bold">{isHindi ? 'कोई सक्रिय हैंडओवर ऑर्डर नहीं' : 'No Active Handover Orders'}</h3>
                <p className="text-muted small">
                  {isHindi
                    ? 'लाभार्थी द्वारा सत्यापित मांग का भुगतान पूरा करने के बाद, वाहन सौंपने के लिए आधिकारिक सीएसडी सप्लाई ऑर्डर यहां दिखाई देंगे।'
                    : 'Once beneficiary completes payment for a verified demand, official CSD supply orders will populate here for physical vehicle release.'}
                </p>
              </div>
            }
          />
        </Card>
      )}

      {/* INLINE WORKFLOW 1: DEMAND VERIFICATION */}
      {verifyingDemand && (
        <Card
          className="mt-4 border-accent"
          title={isHindi ? `मांग समीक्षा व सत्यापन · ${verifyingDemand.demandNo}` : `Review & Verify Demand · ${verifyingDemand.demandNo}`}
          subtitle={isHindi ? 'डीलरशिप सत्यापन डेस्क · अधिकृत हस्ताक्षर' : 'Dealership Verification Desk · Authorized Sign-off'}
          headerAction={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVerifyingDemand(null)}
              disabled={isSubmittingVerification}
            >
              {isHindi ? 'बंद करें' : 'Dismiss'}
            </Button>
          }
        >
          <div className="demand-verification-modal-content">
            {/* Beneficiary & Vehicle Info side-by-side */}
            <div className="grid col-2 gap-2 mb-3">
              <div className="panel p-2 bg-subtle rounded border">
                <span className="micro muted uppercase font-bold block mb-1">
                  {isHindi ? '1. लाभार्थी अधिकारी विवरण' : '1. Beneficiary Officer Details'}
                </span>
                <p className="font-bold text-navy mb-0-25">
                  {verifyingDemand.beneficiaryId?.fullName ||
                    verifyingDemand.userId?.name ||
                    (isHindi ? 'सीएसडी लाभार्थी' : 'CSD Beneficiary')}
                </p>
                <p className="small muted mb-0-5">
                  {isHindi ? 'सेवा संख्या:' : 'Service No:'} <span className="font-mono font-semibold">{verifyingDemand.beneficiaryId?.serviceNumber || '—'}</span>
                </p>
                <p className="small muted mb-0-25">
                  {isHindi ? 'रैंक:' : 'Rank:'} <span className="font-medium text-navy">{verifyingDemand.beneficiaryId?.rank || '—'}</span>
                </p>
                <p className="small muted mb-0-25">
                  {isHindi ? 'मोबाइल:' : 'Mobile:'} <span className="font-medium text-brand">{verifyingDemand.beneficiaryId?.mobile || verifyingDemand.userId?.mobile || '—'}</span>
                </p>
                <p className="small muted">
                  {isHindi ? 'कार्ड आईडी:' : 'Card ID:'} <span className="font-mono">{verifyingDemand.beneficiaryId?.cardId || '—'}</span>
                </p>
              </div>

              <div className="panel p-2 bg-subtle rounded border">
                <span className="micro muted uppercase font-bold block mb-1">
                  {isHindi ? '2. वाहन और उद्धृत मूल्य' : '2. Vehicle & Price Quoted'}
                </span>
                <p className="font-bold text-navy mb-0-25">
                  {verifyingDemand.productSnapshot?.name || (isHindi ? 'आवंटित वाहन' : 'Allocated Vehicle')}
                </p>
                <p className="small muted mb-0-5">
                  {isHindi ? 'SKU इंडेक्स:' : 'SKU Index:'} <span className="font-mono">{verifyingDemand.productSnapshot?.sku || '—'}</span>
                </p>
                <p className="small muted mb-0-25">
                  {isHindi ? 'चयनित रंग:' : 'Selected Color:'} <span className="badge micro info">{verifyingDemand.selectedColor || (isHindi ? 'फ़ैक्टरी डिफ़ॉल्ट' : 'Factory Default')}</span>
                </p>
                <div className="mt-1 p-1 bg-white rounded border">
                  <span className="micro muted block">{isHindi ? 'उद्धृत डीलर मूल्य:' : 'Quoted Dealer Price:'}</span>
                  <span className="font-bold font-mono text-brand text-lg">
                    {inr(verifyingDemand.dealerPrice || verifyingDemand.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Availability Certificate Inspection Box */}
            <div className="panel p-2 mb-3 border rounded panel-muted-bg">
              <span className="micro muted uppercase font-bold block mb-1">
                {isHindi ? '3. अपलोड किया गया उपलब्धता प्रमाणपत्र' : '3. Uploaded Availability Certificate'}
              </span>

              {(() => {
                const cert = getAvailabilityCertDoc(verifyingDemand);
                if (!cert) {
                  return (
                    <div className="p-2 text-center text-muted small">
                      <AlertTriangle size={18} className="text-warning mb-0-5 panel-warning-icon" />
                      {isHindi
                        ? 'इस मांग के साथ कोई उपलब्धता प्रमाणपत्र संलग्न नहीं है। आप ग्राहक से हार्डकॉपी मांग सकते हैं या स्टॉक में होने पर आगे बढ़ सकते हैं।'
                        : 'No Availability Certificate attached with this demand. You may request customer to provide hardcopy or proceed if in stock.'}
                    </div>
                  );
                }

                const isAbsolute = cert.url?.startsWith('http');
                const fileUrl = isAbsolute
                  ? cert.url
                  : `${API_ORIGIN || ''}${cert.url?.startsWith('/') ? '' : '/'}${cert.url}`;

                return (
                  <div className="between align-center p-2 bg-white rounded border">
                    <div className="row align-center gap-1">
                      <FileText size={28} className="text-brand" />
                      <div>
                        <span className="font-semibold block small">{cert.name || 'Availability_Certificate.pdf'}</span>
                        <span className="micro text-success ic-inline"><CheckCircle2 size={12} /> {isHindi ? 'स्कैन और हस्ताक्षरित दस्तावेज़' : 'Scanned Signed Document'}</span>
                      </div>
                    </div>
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn sm primary cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye size={14} />
                      <span>{isHindi ? 'प्रमाणपत्र खोलें' : 'Open Certificate'}</span>
                    </a>
                  </div>
                );
              })()}
            </div>

            {/* Dealership Sign-off Form */}
            <div className="panel p-2 border rounded">
              <span className="micro muted uppercase font-bold block mb-2">
                {isHindi ? '4. शोरूम स्टॉकयार्ड आवंटन और हस्ताक्षर' : '4. Showroom Stockyard Allocation & Sign-off'}
              </span>

              <div className="grid col-2 gap-2 mb-2">
                <div className="fgrp">
                  <label htmlFor="chassisNo" className="form-label">
                    {isHindi ? 'आवंटित चेसिस / VIN संख्या' : 'Allotted Chassis / VIN No.'} <span className="text-danger">*</span>
                  </label>
                  <input
                    id="chassisNo"
                    type="text"
                    className="form-control font-mono"
                    placeholder="e.g. MAH-VIN-2026-9812"
                    value={chassisNo}
                    onChange={(e) => setChassisNo(e.target.value.toUpperCase())}
                  />
                  <p className="micro muted mt-0-25">{isHindi ? 'शोरूम स्टॉकयार्ड में आवंटित भौतिक वाहन संख्या' : 'Physical vehicle number assigned in showroom stockyard'}</p>
                </div>

                <div className="fgrp">
                  <label htmlFor="engineNo" className="form-label">
                    {isHindi ? 'इंजन संख्या (वैकल्पिक)' : 'Engine Number (Optional)'}
                  </label>
                  <input
                    id="engineNo"
                    type="text"
                    className="form-control font-mono"
                    placeholder="e.g. ENG-2198-4421"
                    value={engineNo}
                    onChange={(e) => setEngineNo(e.target.value.toUpperCase())}
                  />
                </div>
              </div>

              <div className="grid col-2 gap-2 mb-2">
                <div className="fgrp">
                  <label htmlFor="deliveryDays" className="form-label">
                    {isHindi ? 'अनुमानित डिलीवरी समय (दिन)' : 'Estimated Delivery Lead Time (Days)'}
                  </label>
                  <input
                    id="deliveryDays"
                    type="number"
                    min="1"
                    max="90"
                    className="form-control"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                  />
                </div>

                <div className="fgrp">
                  <label htmlFor="priceConfirm" className="form-label">
                    {isHindi ? 'मूल्य सत्यापन स्थिति' : 'Price Verification Status'}
                  </label>
                  <input
                    id="priceConfirm"
                    type="text"
                    disabled
                    className="form-control"
                    value={isHindi ? '✓ शोरूम दर सूची से सत्यापित' : '✓ Verified with Showroom Rate List'}
                  />
                </div>
              </div>

              <div className="fgrp">
                <label htmlFor="remarks" className="form-label">
                  {isHindi ? 'डीलरशिप सत्यापन टिप्पणी' : 'Dealership Verification Remarks'}
                </label>
                <textarea
                  id="remarks"
                  rows="2"
                  className="form-control"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 mt-3 border-t">
              <Button
                variant="outline"
                onClick={() => setVerifyingDemand(null)}
                disabled={isSubmittingVerification}
              >
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                variant="outline"
                className="btn-danger-outline"
                icon={X}
                onClick={() => handlePerformVerification('REJECTED')}
                disabled={isSubmittingVerification}
              >
                {isHindi ? 'मांग अस्वीकार करें' : 'Reject Demand'}
              </Button>
              <Button
                variant="primary"
                icon={CheckCircle2}
                onClick={() => handlePerformVerification('VERIFIED')}
                disabled={isSubmittingVerification}
              >
                {isSubmittingVerification
                  ? (isHindi ? 'सत्यापन सहेजा जा रहा है...' : 'Saving Verification...')
                  : (isHindi ? 'उपलब्धता की पुष्टि व अनुमोदन करें' : 'Confirm Availability & Approve')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* INLINE WORKFLOW 2: VEHICLE HANDOVER */}
      {handoverOrder && (
        <Card
          className="mt-4 border-accent"
          title={isHindi ? `ग्राहक वाहन हैंडओवर की पुष्टि करें · ${handoverOrder.orderNo || handoverOrder.id}` : `Confirm Customer Vehicle Handover · ${handoverOrder.orderNo || handoverOrder.id}`}
          subtitle={isHindi ? 'भौतिक गेटपास जारी करें और वाहन सौंपें' : 'Issue Physical Gatepass & Release Vehicle'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setHandoverOrder(null)}>
              {isHindi ? 'बंद करें' : 'Dismiss'}
            </Button>
          }
        >
          <div className="p-2">
            <p className="small muted mb-2">
              {isHindi ? 'भौतिक हैंडओवर गेटपास जारी करने से पहले सत्यापित करें:' : 'Before issuing physical handover gatepass, verify:'}
              <br />{isHindi ? '1. सेवारत/सेवानिवृत्त रक्षा अधिकारी का मूल सीएसडी स्मार्ट कार्ड।' : '1. Original CSD Smart Card of the serving/retired defence officer.'}
              <br />{isHindi ? '2. सीएसडी परिपत्र के अनुसार शून्य हैंडलिंग या दस्तावेज़ीकरण शुल्क लिया गया है।' : '2. Zero handling or documentation charges levied as per CSD circular.'}
            </p>

            <div className="fgrp mb-2">
              <label htmlFor="handoverNotes" className="form-label">
                {isHindi ? 'डिलीवरी नोट्स / गेटपास मुहर रिकॉर्ड' : 'Delivery Notes / Gatepass Stamp Record'}
              </label>
              <textarea
                id="handoverNotes"
                rows="3"
                className="form-control"
                placeholder={isHindi ? 'वाहन की जांच की गई और संतोषजनक स्थिति में लाभार्थी को सौंपा गया।' : 'Vehicle inspected and released to beneficiary in satisfactory condition.'}
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" onClick={() => setHandoverOrder(null)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                variant="primary"
                icon={Check}
                onClick={handlePerformHandover}
                disabled={isSubmittingHandover}
              >
                {isSubmittingHandover
                  ? (isHindi ? 'प्रक्रिया जारी...' : 'Processing...')
                  : (isHindi ? 'डिलीवरी की पुष्टि करें और जारी करें' : 'Confirm Delivery & Release')}
              </Button>
            </div>
          </div>
        </Card>
      )}
      <DocumentPreviewModal isOpen={!!previewDoc} doc={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
