import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Building, Store, CreditCard, User, FileText, Printer, AlertCircle, Truck, ChevronRight, ExternalLink, XCircle, Landmark, BadgeCheck } from 'lucide-react';
import { useGetDemandByIdQuery } from '../redux/api/demandApi.js';
import { useSubmitDirectTransferMutation } from '../redux/api/paymentApi.js';
import InlinePaymentCard from '../components/common/InlinePaymentCard.jsx';
import OnlinePaymentCard from '../components/common/OnlinePaymentCard.jsx';
import { isPayable, getStatusLabel, isAwaitingDepotApproval, paymentMethodLabel, paymentStatusLabel } from '../utils/demandStatus.js';
import Loader from '../components/common/Loader.jsx';
import DemandRejectionBanner from '../components/common/DemandRejectionBanner.jsx';
import { useTranslation } from '../i18n/index.js';

export default function DemandDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, locale, isHindi } = useTranslation();

  const {
    data: demandData,
    isLoading: loading,
    isError,
    error,
    refetch: fetchDemand,
  } = useGetDemandByIdQuery(id);

  const [submitDirectTransfer] = useSubmitDirectTransferMutation();
  const demand = demandData?.data || demandData;

  // Inline payment form toggle
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showOnlineForm, setShowOnlineForm] = useState(false);

  const handlePaymentSubmitSuccess = async (paymentPayload) => {
    try {
      if (paymentPayload && (paymentPayload.selfAccount?.utr || paymentPayload.utrNumber)) {
        const targetDemandId = demand._id || demand.id;
        const utr = paymentPayload.selfAccount?.utr || paymentPayload.utrNumber;
        const bank = paymentPayload.selfAccount?.bank || paymentPayload.bankName || 'State Bank of India';
        const date = paymentPayload.selfAccount?.date || paymentPayload.depositDate || new Date().toISOString();
        const remarks = `Bank Transfer UTR: ${utr} (${bank}). Amount: ₹${paymentPayload.totalPaid || demand.totalAmount}`;

        await submitDirectTransfer({
          demandId: targetDemandId,
          utrNumber: utr,
          bankName: bank,
          depositDate: date,
          remarks,
        }).unwrap();
      }
      setShowPaymentForm(false);
      fetchDemand();
    } catch (e) {
      alert(e?.data?.message || e.message || 'Error submitting payment details');
    }
  };

  if (loading) {
    return (
      <Loader variant="page" label={isHindi ? 'मांग विवरण लोड हो रहा है' : 'Loading demand details'} />
    );
  }

  if (error || !demand) {
    return (
      <div className="portal-card-state-error">
        <AlertCircle size={48} className="portal-error-icon" />
        <h2 className="portal-error-title">{isHindi ? 'मांग नहीं मिली' : 'Demand Not Found'}</h2>
        <p className="portal-error-desc">{isHindi ? 'अनुरोधित मांग सीएसडी डेटाबेस में नहीं मिली।' : 'The requested demand could not be located in the CSD database.'}</p>
        <Link to="/demands" className="btn btn-primary portal-btn-inline">
          {isHindi ? 'मांग सूची पर लौटें' : 'Back to Demands'}
        </Link>
      </div>
    );
  }

  const demandId = demand.demandNo || demand._id;
  const beneficiary = demand.beneficiaryId || {};
  const dealer = demand.dealerId || {};
  const depot = demand.depotId || {};
  const urc = demand.urcId || {};
  const product = demand.productId || {};
  const snapshot = demand.productSnapshot || {};

  const netAmount = demand.totalAmount || demand.unitPrice || 0;
  const paymentsList = demand.payments || [];

  // Canonical lifecycle steps matching Depot Approval before Payment
  const canonicalTimeline = [
    { key: 'CREATED', label: isHindi ? '1. मांग दर्ज' : '1. Demand Lodged', sub: isHindi ? 'दस्तावेजों के साथ मांग दर्ज; डिपो जांच लंबित' : 'Demand lodged with documents; depot scrutiny pending' },
    { key: 'APPROVED', label: isHindi ? '2. डिपो अनुमोदन' : '2. Depot Approval', sub: isHindi ? 'डिपो द्वारा स्वीकृत — भुगतान सक्रिय' : 'Approved by depot — payment enabled' },
    { key: 'PROCESSING', label: isHindi ? '3. भुगतान एवं डिपो सत्यापन' : '3. Payment & Depot Verification', sub: isHindi ? 'भुगतान हो चुका है; डिपो जांच कर सप्लाई ऑर्डर तैयार करता है' : 'Payment made; depot verifies it and prepares Supply Order' },
    { key: 'SUPPLY_ORDER_ISSUED', label: isHindi ? '4. सप्लाई ऑर्डर जारी (URC)' : '4. Supply Order Issued (URC)', sub: isHindi ? 'सप्लाई ऑर्डर यूआरसी को सौंप दिया गया' : 'Supply Order handed over to URC' },
    { key: 'COMPLETED', label: isHindi ? '5. डिलीवरी पूर्ण' : '5. Delivery Completed', sub: isHindi ? 'लाभार्थी को उत्पाद वितरित किया गया' : 'Item delivered to beneficiary' },
  ];

  const statusOrder = ['CREATED', 'APPROVED', 'PAYMENT_PENDING', 'PROCESSING', 'SUPPLY_ORDER_ISSUED', 'COMPLETED'];

  const currentStatus = (demand.status || 'CREATED').toUpperCase();
  const stepKey = currentStatus === 'PAYMENT_PENDING' ? 'APPROVED' : ['PAID', 'DEPOT_PROCESSING', 'DEALER_VERIFICATION'].includes(currentStatus) ? 'PROCESSING' : currentStatus;
  const currentStepIndex = Math.max(0, canonicalTimeline.findIndex((st) => st.key === stepKey));
  const isTerminated = currentStatus === 'CANCELLED' || currentStatus === 'REJECTED' || currentStatus === 'EXPIRED';

  const normStatus = (demand.status || '').toUpperCase();
  // Payment is open while the demand is on hold and unpaid (manual: payment comes before the depot sees the demand)
  const canMakePayment = !isTerminated && isPayable(demand);

  return (
    <div className="demand-detail-container">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="checkout-breadcrumb-nav">
        <ol className="checkout-breadcrumb-list">
          <li><Link to="/" className="checkout-breadcrumb-link">{t('checkout.breadcrumbs.home')}</Link></li>
          <li><ChevronRight size={13} /></li>
          <li><Link to="/demands" className="checkout-breadcrumb-link">{isHindi ? 'मांगें' : 'Demands'}</Link></li>
          <li><ChevronRight size={13} /></li>
          <li><span aria-current="page" className="checkout-breadcrumb-active">{demandId}</span></li>
        </ol>
      </nav>

      {/* Top Header Card */}
      <div className="demand-detail-header-card">
        <div>
          <div className="flex-align-center-gap-sm">
            <Link to="/demands" className="checkout-breadcrumb-link" title={isHindi ? 'मांग सूची पर लौटें' : 'Back to demands'}>
              <ArrowLeft size={18} />
            </Link>
            <h1 className="checkout-page-heading m-0">
              {isHindi ? 'मांग #' : 'Demand #'}{demandId}
            </h1>
            <span className={`checkout-spec-pill ${
 ['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(currentStatus)
 ? 'badge-verified-pill'
 : isTerminated
 ? 'status-onhold text-danger'
 : currentStatus === 'CREATED'
 ? 'status-onhold'
 : 'status-processing'
 }`}>
              {getStatusLabel(demand).toUpperCase()}
            </span>
          </div>
          <div className="csd-form-helper-text mt-xs">
            {isHindi ? 'बुकिंग तिथि:' : 'Date of Booking:'} <strong>{new Date(demand.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}</strong> • {isHindi ? 'लाभार्थी:' : 'Beneficiary:'} <strong>{beneficiary.name || beneficiary.fullName || (isHindi ? 'सत्यापित लाभार्थी' : 'Verified Beneficiary')}</strong>
            {demand.supplyOrderNo ? <> • {isHindi ? 'सप्लाई ऑर्डर:' : 'Supply Order:'} <strong className="font-mono">{demand.supplyOrderNo}</strong></> : null}
          </div>
        </div>

        <div className="portal-flex-wrap-gap-xs ">
          {canMakePayment && (
            <button
              onClick={() => setShowPaymentForm(true)}
              className="btn-action-upload-details flex-align-center-gap-xs"
            >
              <CreditCard size={16} />
              {isHindi ? 'अभी भुगतान करें / बैंक ट्रांसफर जमा करें' : 'Pay Now / Submit Bank Transfer'}
            </button>
          )}
        </div>
      </div>

      {/* Workflow Phase Notification Banners */}
      <DemandRejectionBanner demand={demand} />
      {isAwaitingDepotApproval(demand) && (
        <div className="csd-alert-banner info mb-4">
          <Clock size={20} className="alert-banner-icon" color="#1e4fd8" />
          <div>
            <strong>{isHindi ? 'डिपो अनुमोदन लंबित' : 'Pending depot approval'}</strong>
            <p className="mb-0 text-xs">{isHindi ? 'डिपो आपके दस्तावेज़ों और पात्रता की जांच कर रहा है। मांग स्वीकृत होते ही यहां भुगतान बटन सक्रिय हो जाएगा।' : 'The depot is verifying your documents and entitlement. The payment button will be enabled here once the demand is approved.'}</p>
          </div>
        </div>
      )}

      {canMakePayment && demand.paymentStatus !== 'PENDING_VERIFICATION' && (
        <div className="csd-alert-banner warning mb-4" style={{ background: '#ecfdf5', borderColor: '#86efac' }}>
          <CheckCircle2 size={20} className="alert-banner-icon" color="#15803d" />
          <div style={{ flex: 1 }}>
            <strong style={{ color: '#15803d' }}>{isHindi ? 'डिपो द्वारा स्वीकृत — भुगतान सक्रिय' : 'Approved by Depot — payment enabled'}</strong>
            <p className="mb-0 text-xs" style={{ color: '#166534', marginTop: '2px' }}>
              {isHindi
                ? 'आपकी मांग डिपो द्वारा स्वीकृत कर दी गई है। रसीद अपलोड के साथ डायरेक्ट बैंक ट्रांसफर (NEFT/RTGS) से भुगतान करें, या यदि कोई ऋण नहीं लिया है तो ऑनलाइन भुगतान करें। डिपो भुगतान की पुष्टि कर सप्लाई ऑर्डर जारी करेगा।'
                : 'Your demand is approved by the depot. Pay by Direct Bank Transfer (NEFT/RTGS) with receipt upload, or pay online if no loan is taken. The depot will then verify the payment and issue the Supply Order.'}
            </p>
          </div>
          <button
            onClick={() => setShowPaymentForm(!showPaymentForm)}
            className="btn-primary-action flex-align-center-gap-xs"
            style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
          >
            <CreditCard size={15} />
            {showPaymentForm ? (isHindi ? 'भुगतान फॉर्म छिपाएं' : 'Hide Payment Form') : (isHindi ? 'बैंक ट्रांसफर जमा करें' : 'Submit Bank Transfer')}
          </button>
          {!demand?.loan?.isLoan && (
            <button
              onClick={() => { setShowOnlineForm(true); setShowPaymentForm(false); }}
              className="btn-secondary-action flex-align-center-gap-xs"
              style={{ padding: '0.45rem 1rem', fontSize: '0.82rem' }}
            >
              <CreditCard size={15} />
              {isHindi ? 'ऑनलाइन भुगतान करें' : 'Pay Online'}
            </button>
          )}
        </div>
      )}

      {showOnlineForm && canMakePayment && (
        <div className="mb-4">
          <OnlinePaymentCard
            demand={demand}
            onCancel={() => setShowOnlineForm(false)}
            onPaid={() => {
              setShowOnlineForm(false);
              fetchDemand();
            }}
          />
        </div>
      )}

      {showPaymentForm && (
        <div className="mb-4">
          <InlinePaymentCard
            demand={demand}
            onCancel={() => setShowPaymentForm(false)}
            onPaymentSubmitted={() => {
              setShowPaymentForm(false);
              fetchDemand();
            }}
          />
        </div>
      )}

      {demand.paymentStatus === 'PENDING_VERIFICATION' && (
        <div className="csd-alert-banner info mb-4">
          <Clock size={20} className="alert-banner-icon" color="#1e4fd8" />
          <div>
            <strong>{isHindi ? 'भुगतान संदर्भ (UTR) जमा — डिपो वित्त सत्यापन प्रतीक्षित' : 'Payment Reference (UTR) Submitted — Awaiting Depot Finance Verification'}</strong>
            <p className="mb-0 text-xs">
              {isHindi
                ? 'आपका लेनदेन विवरण प्राप्त हो गया है और आधिकारिक सीएसडी रसीद सत्यापन के लिए जमा कर दिया गया है। डिपो वित्त अधिकारी द्वारा राशि की पुष्टि के बाद सप्लाई ऑर्डर यूआरसी को जारी किया जाएगा।'
                : 'Your transaction details have been received and submitted for Official CSD Receipt verification. Once the Depot Finance Officer confirms the funds, your Local Supply Order will be issued and handed over to URC for delivery.'}
            </p>
          </div>
        </div>
      )}

      {/* Termination Notice if Cancelled / Rejected */}
      {isTerminated && currentStatus !== 'REJECTED' && (
        <div className="csd-alert-banner danger mb-4">
          <XCircle size={20} className="alert-banner-icon" />
          <div>
            <strong>{isHindi ? `मांग स्थिति: ${currentStatus}` : `Demand ${currentStatus}`}</strong>
            <p className="mb-0 text-xs">{isHindi ? 'यह मांग आगे नहीं बढ़ सकती। कारण:' : 'This demand cannot proceed further. Reason:'} {demand.remarks || (isHindi ? 'सीएसडी प्रशासनिक नियमों के तहत समाप्त।' : 'Terminated per CSD administrative rules.')}</p>
          </div>
        </div>
      )}

      {/* Demand Status Timeline */}
      <div className="checkout-card mb-4">
        <h2 className="checkout-card-title mb-2">
          <Clock size={18} color="var(--brand)" />
          <span>{isHindi ? 'मांग स्थिति समयरेखा' : 'Demand Status Timeline'}</span>
        </h2>

        <div className="demand-timeline-grid">
          {canonicalTimeline.map((st, idx) => {
            const isCompleted = !isTerminated && idx < currentStepIndex;
            const isCurrent = !isTerminated && (st.key === currentStatus || (idx === currentStepIndex));

            return (
              <div
                key={st.key}
                className={`timeline-step-card ${isCurrent ? 'is-current' : isCompleted ? 'is-completed' : ''}`}
              >
                <div className="timeline-step-header">
                  <div
                    className={`checkout-step-badge checkout-step-badge-sm ${isCompleted ? 'completed' : isCurrent ? 'current' : 'upcoming'}`}
                  >
                    {isCompleted ? <CheckCircle2 size={15} /> : idx + 1}
                  </div>
                  <div className={`timeline-step-title ${isCurrent ? 'is-current' : isCompleted ? 'is-completed' : 'is-upcoming'}`}>
                    {st.label}
                  </div>
                </div>
                <div className="csd-form-helper-text timeline-step-desc">
                  {st.sub}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid of Canonical Sections */}
      <div className="checkout-form-row-2">

        {/* 1. Product Information */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <Truck size={17} color="#1e4fd8" />
            <span>1. Product Information</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">Vehicle / Item Name</div>
              <div className="beneficiary-field-value">{product.name || snapshot.name || 'CSD AFD Product'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">SKU / Index No</div>
              <div className="beneficiary-field-value">{product.sku || snapshot.sku || 'N/A'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{t('checkout.successPage.colorLabel')}</div>
              <div className="beneficiary-field-value">{demand.selectedColor || 'Standard'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'मात्रा' : 'Quantity'}</div>
              <div className="beneficiary-field-value">{demand.quantity || 1} {isHindi ? 'इकाई' : 'Unit'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'चेसिस / इंजन आवंटन' : 'Chassis / Engine Allocation'}</div>
              <div className="beneficiary-field-value">
                {demand.dealerVerification?.chassisNo ? `${demand.dealerVerification.chassisNo} / ${demand.dealerVerification?.engineNo || ''}` : (isHindi ? 'डीलर आवंटन लंबित' : 'Pending Dealer Allocation')}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Beneficiary Information */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <User size={17} color="#1e4fd8" />
            <span>{isHindi ? '2. लाभार्थी विवरण' : '2. Beneficiary Information'}</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">{isHindi ? 'लाभार्थी का पूरा नाम' : 'Beneficiary Full Name'}</div>
              <div className="beneficiary-field-value">{beneficiary.name || beneficiary.fullName || 'CSD Beneficiary'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'कैंटीन कार्ड आईडी / सेवा संख्या' : 'Canteen Card ID / Service No'}</div>
              <div className="beneficiary-field-value">{beneficiary.cardId || beneficiary.serviceNumber || 'N/A'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'सेवा / संगठन' : 'Service / Organization'}</div>
              <div className="beneficiary-field-value">{beneficiary.organization || beneficiary.rank || beneficiary.employmentStatus || 'N/A'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{t('checkout.additionalInfo.payLevel')}</div>
              <div className="beneficiary-field-value">{demand.payLevel || beneficiary.payLevel || 'Standard'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{t('checkout.beneficiaryCard.entitlementCategory')}</div>
              <div className="beneficiary-field-value">{beneficiary.entitlement || beneficiary.category || 'AFD Entitled'}</div>
            </div>
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">{isHindi ? 'डिलीवरी एवं पंजीकरण पता' : 'Delivery & Registration Address'}</div>
              <div className="beneficiary-field-value">{demand.deliveryAddress?.address || 'CSD Registered Address'} ({demand.deliveryAddress?.state || ''} - {demand.deliveryAddress?.pinCode || ''})</div>
            </div>
          </div>
        </div>

        {/* 3. Dealer Information */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <Building size={17} color="#1e4fd8" />
            <span>{isHindi ? '3. अधिकृत डीलर विवरण' : '3. Authorized Dealer Information'}</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">{isHindi ? 'डीलर का नाम' : 'Dealer Name'}</div>
              <div className="beneficiary-field-value">{dealer.name || t('checkout.summary.authorizedDealerFallback')}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'डीलर कोड' : 'Dealer Code'}</div>
              <div className="beneficiary-field-value">{dealer.code || 'N/A'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'स्थान (शहर / राज्य)' : 'Location (City / State)'}</div>
              <div className="beneficiary-field-value">{dealer.city || ''} {dealer.state ? `(${dealer.state})` : ''}</div>
            </div>
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">{isHindi ? 'शोरूम पता' : 'Showroom Address'}</div>
              <div className="beneficiary-field-value">{dealer.address || (isHindi ? 'अधिकृत डीलरशिप पता' : 'Authorized Dealership Address')}</div>
            </div>
          </div>
        </div>

        {/* 4 & 5. CSD Location Hierarchy */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <Store size={17} color="#1e4fd8" />
            <span>{isHindi ? '4 एवं 5. सीएसडी स्थान पदानुक्रम' : '4 & 5. CSD Location Hierarchy'}</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box beneficiary-field-full">
              <div className="beneficiary-field-label">{isHindi ? 'अधिकृत मूल्य क्षेत्र (Price Zone)' : 'Authorized Price Zone'}</div>
              <div className="beneficiary-field-value">{demand.priceZone || 'CSD Price Zone'}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'स्वीकृतकर्ता सीएसडी डिपो' : 'Sanctioning CSD Depot'}</div>
              <div className="beneficiary-field-value">{depot.name || 'CSD Depot'}</div>
              <div className="csd-form-helper-text">{isHindi ? 'कोड:' : 'Code:'} {depot.code || 'N/A'} ({depot.city || ''})</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'संकलन यूआरसी कैंटीन' : 'Collecting URC Canteen'}</div>
              <div className="beneficiary-field-value">{urc.name || 'Parent URC'}</div>
              <div className="csd-form-helper-text">{isHindi ? 'कोड:' : 'Code:'} {urc.code || 'N/A'} ({urc.city || ''})</div>
            </div>
          </div>
        </div>

        {/* 6. Pricing & Authoritative Valuation */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <CreditCard size={17} color="#1e4fd8" />
            <span>{isHindi ? '6. आधिकारिक मूल्य निर्धारण' : '6. Authoritative Pricing'}</span>
          </h3>
          <table className="demand-summary-calc-table">
            <tbody>
              <tr>
                <td>{isHindi ? 'इकाई आधार / सीएसडी मूल मूल्य' : 'Unit Base / CSD Basic Price'}</td>
                <td>₹ {Number(demand.unitPrice || snapshot.price || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
              {demand.priceBreakup && (
                <>
                  <tr>
                    <td>CGST + SGST ({demand.priceBreakup.gstPercent ?? 0}%)</td>
                    <td>₹ {Number((demand.priceBreakup.cgst || 0) + (demand.priceBreakup.sgst || 0)).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                  <tr>
                    <td>{t('checkout.summary.incidentalCharges')} ({demand.priceBreakup.incidentalPercent ?? 0}%)</td>
                    <td>₹ {Number(demand.priceBreakup.incidental || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                </>
              )}
              {demand.taxAmount > 0 && (
                <tr>
                  <td>{isHindi ? 'रियायती कर एवं वैधानिक उपकर' : 'Concessional Taxes & Statutory Cess'}</td>
                  <td>₹ {Number(demand.taxAmount).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              )}
              {demand.loan?.isLoan && (
                <tr className="text-brand">
                  <td>{isHindi ? 'स्वीकृत बैंक ऋण घटक' : 'Sanctioned Bank Loan Component'}</td>
                  <td>₹ {Number(demand.loan.loanAmount || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({demand.loan.bankName || 'Bank'})</td>
                </tr>
              )}
              <tr className="demand-summary-net-row">
                <td>{isHindi ? 'कुल शुद्ध मांग राशि' : 'Total Net Demand Amount'}</td>
                <td className="demand-summary-net-price">₹ {Number(netAmount).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 7. Payment State & Verification */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <Landmark size={17} color="#1e4fd8" />
            <span>{isHindi ? '7. भुगतान विवरण' : '7. Payment'}</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'भुगतान माध्यम' : 'Payment Mode'}</div>
              <div className="beneficiary-field-value">{paymentMethodLabel(demand.paymentMethod)}</div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'भुगतान स्थिति' : 'Payment Status'}</div>
              <div className="beneficiary-field-value font-semibold">
                {paymentStatusLabel(demand.paymentStatus)}
              </div>
            </div>
            {demand.remarks && (
              <div className="beneficiary-field-box beneficiary-field-full">
                <div className="beneficiary-field-label">{isHindi ? 'भुगतान विवरण / UTR संदर्भ' : 'Payment Particulars / UTR Reference'}</div>
                <div className="beneficiary-field-value">{demand.remarks}</div>
              </div>
            )}
            {paymentsList.length > 0 && (
              <div className="beneficiary-field-box beneficiary-field-full">
                <div className="beneficiary-field-label">{isHindi ? 'खाते पर भुगतान रिकॉर्ड' : 'Payment Records on Ledger'}</div>
                <div className="portal-flex-col-gap-xs mt-1">
                  {paymentsList.map((p, idx) => (
                    <div key={idx} className="ledger-row">
                      <span>{isHindi ? 'रसीद' : 'Receipt'} <strong>{p.paymentNo}</strong> · {paymentMethodLabel(p.method)}</span>
                      <span className="nowrap"><strong>₹ {Number(p.amount).toLocaleString(locale)}</strong> · {p.status === 'SUCCESS' ? (isHindi ? 'प्राप्त' : 'Received') : p.status === 'INITIATED' ? (isHindi ? 'सत्यापन प्रतीक्षित' : 'Awaiting verification') : p.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 8. Eligibility Details */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <BadgeCheck size={17} color="#1e4fd8" />
            <span>{isHindi ? '8. आधिकारिक पात्रता सत्यापन' : '8. Official Eligibility Verification'}</span>
          </h3>
          <div className="beneficiary-read-only-grid">
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'पात्रता सत्यापन स्थिति' : 'Eligibility Verification Status'}</div>
              <div className="beneficiary-field-value text-success font-semibold">
                {demand.eligibility?.eligible !== false ? (isHindi ? '✓ खरीद के लिए पात्र' : '✓ ELIGIBLE FOR PURCHASE') : (isHindi ? 'अपात्र' : 'INELIGIBLE')}
              </div>
            </div>
            <div className="beneficiary-field-box">
              <div className="beneficiary-field-label">{isHindi ? 'सत्यापन टिप्पणी / नियम कारण' : 'Verification Note / Rule Reason'}</div>
              <div className="beneficiary-field-value">{demand.eligibility?.reason || (isHindi ? 'AFD पात्रता नियमों के अंतर्गत सत्यापित' : 'Verified under AFD Entitlement Rules')}</div>
            </div>
          </div>
        </div>

        {/* 9. Attached Documents */}
        <div className="demand-detail-section">
          <h3 className="demand-detail-section-title">
            <FileText size={17} color="var(--brand)" />
            <span>{isHindi ? '9. संलग्न दस्तावेज़' : '9. Attached Documents'}</span>
          </h3>
          <div className="portal-flex-col-gap-sm">
            {(demand.documents && demand.documents.length > 0) ? (
              demand.documents.map((doc, i) => (
                <div key={i} className="doc-upload-preview-card">
                  <div className="doc-upload-preview-left">
                    <div className="doc-upload-file-icon">
                      <FileText size={18} />
                    </div>
                    <div className="doc-upload-file-details">
                      <span className="doc-upload-filename">{doc.name || doc.type}</span>
                      <span className="doc-upload-meta-status">{doc.type}</span>
                    </div>
                  </div>
                  {doc.url ? (
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="checkout-spec-pill badge-verified-pill flex-align-center-gap-xs cursor-pointer text-decoration-none"
                      style={{ border: 'none', background: 'var(--brand-light, #eff6ff)', color: 'var(--brand, #1e4fd8)' }}
                    >
                      <ExternalLink size={12} /> {t('common.view')}
                    </a>
                  ) : (
                    <span className="checkout-spec-pill badge-verified-pill">{isHindi ? 'संलग्न' : 'Attached'}</span>
                  )}
                </div>
              ))
            ) : (
              <p className="text-muted small">{isHindi ? 'इस मांग के साथ कोई बाहरी दस्तावेज़ संलग्न नहीं है।' : 'No external documents attached to this demand.'}</p>
            )}
          </div>
        </div>

      </div>

      {/* 10. Audit Status History */}
      {/* {demand.statusHistory && demand.statusHistory.length > 0 && (
        <div className="checkout-card mt-4">
          <h3 className="checkout-card-title mb-3">
            <Clock size={16} /> Audit Trail & Status History
          </h3>
          <div className="portal-flex-col-gap-xs">
            {demand.statusHistory.map((h, i) => (
              <div key={i} className="between py-2 border-b text-xs">
                <div>
                  <strong>{h.from || 'START'}</strong> → <strong className="text-brand">{h.to}</strong>: {h.note || 'State updated'}
                </div>
                <div className="text-muted">
                  {new Date(h.at).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )} */}
    </div>
  );
}
