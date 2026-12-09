import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { CreditCard, AlertCircle, CheckCircle2, ArrowLeft, XCircle, Building, Store, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Timeline from '../../components/common/Timeline.jsx';

import { EmptyState } from '../../components/common/States.jsx';
import { useGetDemandByIdQuery, useCancelDemandMutation } from '../../redux/api/demandApi.js';
import { useSubmitDirectTransferMutation } from '../../redux/api/paymentApi.js';
import InlinePaymentCard from '../../components/common/InlinePaymentCard.jsx';
import OnlinePaymentCard from '../../components/common/OnlinePaymentCard.jsx';
import { getErrorMessage } from '../../utils/apiError.js';
import { isPayable, canCancel, paymentStatusLabel } from '../../utils/demandStatus.js';
import Loader from '../../components/common/Loader.jsx';
import DemandRejectionBanner from '../../components/common/DemandRejectionBanner.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function BeneficiaryDemandDetail() {
  const { t, locale, isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [cancelReason, setCancelReason] = useState('Beneficiary request');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showOnlineForm, setShowOnlineForm] = useState(false);
  const [toast, setToast] = useState({ type: '', message: '' });

  const {
    data: demandData,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetDemandByIdQuery(id);

  const [cancelDemandMutation, { isLoading: isCancelling }] = useCancelDemandMutation();
  const [submitDirectTransfer] = useSubmitDirectTransferMutation();

  const demand = demandData?.data || demandData;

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
      showToast('success', 'Payment details / UTR submitted successfully! Awaiting depot verification.');
      refetch();
    } catch (e) {
      showToast('error', e?.data?.message || e.message || 'Error submitting payment details');
    }
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4000);
  };

  const handleCancel = async () => {
    try {
      await cancelDemandMutation({ id, reason: cancelReason }).unwrap();
      setShowCancelPrompt(false);
      showToast('success', 'Demand has been cancelled successfully.');
      refetch();
    } catch (err) {
      showToast('error', getErrorMessage(err, 'Failed to cancel demand.'));
    }
  };

  if (isLoading) return <Loader label={isHindi ? 'सीएसडी डेटाबेस से मांग विवरण लोड हो रहा है...' : 'Retrieving demand details from CSD database...'} />;

  if (isError || !demand) {
    return (
      <EmptyState
        title={isHindi ? 'मांग नहीं मिली' : 'Demand Not Found'}
        message={getErrorMessage(error, isHindi ? `मांग ${id} अभिलेखों में नहीं मिली।` : `The demand ${id} could not be located in records.`)}
        action={
          <Link to="/beneficiary/demands" className="btn btn-primary">
            {isHindi ? 'मांग सूची पर लौटें' : 'Back to Demands'}
          </Link>
        }
      />
    );
  }

  const normStatus = (demand.status || '').toUpperCase();
  const isApprovedAndPayable = isPayable(demand);
  const isPaymentPending = isApprovedAndPayable;
  const isAwaitingDepotApproval = ['CREATED', 'PROCESSING'].includes(normStatus);
  const paymentDone = ['PAID', 'PENDING_VERIFICATION'].includes((demand.paymentStatus || '').toUpperCase());

  const product = demand.productId || {};
  const depot = demand.depotId || {};
  const dealer = demand.dealerId || {};
  const urc = demand.urcId || {};

  // Status mapping for milestone timeline
  const timelineItems = (demand.statusHistory && demand.statusHistory.length > 0)
    ? demand.statusHistory.map((h, i) => ({
        step: String(h.to || h.status || '').replace(/_/g, ' '),
        date: new Date(h.at || h.changedAt || demand.createdAt).toLocaleDateString(locale),
        status: i === demand.statusHistory.length - 1 ? 'current' : 'completed',
        note: h.note || h.comment || h.remarks || (isHindi ? 'स्थिति अपडेट दर्ज' : 'Status update logged'),
      }))
    : [
        {
          step: isHindi ? 'मांग बनाई गई' : 'Demand Created',
          date: new Date(demand.createdAt).toLocaleDateString(locale),
          status: 'completed',
          note: `${isHindi ? 'मांग संख्या:' : 'Demand No:'} ${demand.demandNo || demand._id}`,
        },
        {
          step: isHindi ? 'ट्रेज़री भुगतान' : 'Treasury Payment',
          date: paymentDone ? (isHindi ? 'प्राप्त' : 'Received') : (isHindi ? 'लंबित' : 'Pending'),
          status: paymentDone ? 'completed' : isPaymentPending ? 'current' : 'pending',
          note: paymentDone ? (isHindi ? 'भुगतान प्राप्त हुआ' : 'Payment received') : (isHindi ? 'भुगतान प्रतीक्षित' : 'Awaiting payment'),
        },
        {
          step: isHindi ? 'डिपो आवंटन एवं सप्लाई ऑर्डर' : 'Depot Allocation & Supply Order',
          date: demand.supplyOrderNo ? (isHindi ? 'जारी' : 'Issued') : (isHindi ? 'लंबित' : 'Pending'),
          status: demand.supplyOrderNo ? 'completed' : 'pending',
          note: demand.supplyOrderNo || (isHindi ? 'क्षेत्रीय डिपो पर लंबित' : 'Pending on regional depot'),
        },
        {
          step: isHindi ? 'डीलर हैंडओवर एवं डिलीवरी' : 'Dealer Handover & Delivery',
          date: demand.status === 'COMPLETED' ? (isHindi ? 'पूर्ण' : 'Completed') : (isHindi ? 'लंबित' : 'Pending'),
          status: demand.status === 'COMPLETED' ? 'completed' : 'pending',
          note: isHindi ? 'अंतिम भौतिक डिलीवरी' : 'Final physical delivery',
        },
      ];

  return (
    <div className="demand-detail-page">
      <div className="mb-2">
        <Link to="/beneficiary/demands" className="row align-center gap-1 link small font-semibold">
          <ArrowLeft size={16} />
          {isHindi ? 'सभी मांगों पर वापस जाएं' : 'Back to All Demands'}
        </Link>
      </div>

      <DemandRejectionBanner demand={demand} />

      <PageHeader
        title={`${isHindi ? 'मांग विवरण' : 'Demand Details'} · ${demand.demandNo || demand._id?.slice(-8).toUpperCase()}`}
        subtitle={`${isHindi ? 'जमा तिथि:' : 'Submitted on'} ${new Date(demand.createdAt).toLocaleDateString(locale)}`}
        badge={<StatusBadge status={demand.status} />}
        actions={
          <div className="row gap-1 align-center">
            {isApprovedAndPayable && (
              <Button
                variant="primary"
                icon={CreditCard}
                onClick={() => { setShowPaymentForm(!showPaymentForm); setShowOnlineForm(false); }}
                style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 700 }}
              >
                {t('beneficiary.demands.payNow')}
              </Button>
            )}
            {canCancel(demand) && (
              <Button
                variant="ghost"
                className="text-danger"
                icon={XCircle}
                onClick={() => setShowCancelPrompt(!showCancelPrompt)}
              >
                {t('beneficiary.demands.cancelDemand')}
              </Button>
            )}
          </div>
        }
      />

      {/* Inline Cancellation Confirmation Banner */}
      {showCancelPrompt && (
        <div className="alert-banner error mb-3 p-3 bg-red-50 border border-red-200 rounded flex items-center justify-between">
          <div>
            <strong className="text-bad-strong block">
              {isHindi
                ? `क्या आप वाकई मांग ${demand.demandNo || demand._id} रद्द करना चाहते हैं?`
                : `Are you sure you want to cancel Demand ${demand.demandNo || demand._id}?`}
            </strong>
            <p className="text-xs text-red-700 m-0 mt-hair">
              {isHindi
                ? 'इससे क्षेत्रीय डिपो से वाहन आवंटन वापस ले लिया जाएगा। यह कार्रवाई पूर्ववत नहीं की जा सकती।'
                : 'This will withdraw the vehicle allocation from the regional depot. This operation cannot be undone.'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowCancelPrompt(false)}>
              {isHindi ? 'मांग बनाए रखें' : 'Keep Demand'}
            </Button>
            <Button variant="danger" size="sm" loading={isCancelling} onClick={handleCancel}>
              {isHindi ? 'रद्द करने की पुष्टि करें' : 'Confirm Cancellation'}
            </Button>
          </div>
        </div>
      )}

      {/* Online payment (SBIePay / NDML) */}
      {showOnlineForm && isApprovedAndPayable && (
        <div className="mb-4">
          <OnlinePaymentCard
            demand={demand}
            onCancel={() => setShowOnlineForm(false)}
            onPaid={() => {
              setShowOnlineForm(false);
              refetch();
            }}
          />
        </div>
      )}

      {/* Inline Payment Submission Card */}
      {showPaymentForm && (
        <div className="mb-4">
          <InlinePaymentCard
            demand={demand}
            onCancel={() => setShowPaymentForm(false)}
            onPaymentSubmitted={() => {
              setShowPaymentForm(false);
              refetch();
            }}
          />
        </div>
      )}

      {toast.message && (
        <div
          className={`alert-banner ${toast.type === 'error' ? 'error bg-red-50 text-red-800' : 'success'} mb-2 small`}
          role="alert"
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Stage Alert Banners */}
      {isAwaitingDepotApproval && (
        <div className="alert-banner info mb-3" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '12px 16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Clock size={20} color="#2563eb" className="flex-shrink-0" />
          <div style={{ flex: 1 }}>
            <strong style={{ display: 'block', fontSize: '13px' }}>
              {normStatus === 'CREATED'
                ? (isHindi ? 'डिपो अनुमोदन लंबित' : 'Pending depot approval')
                : (isHindi ? 'डिपो पर लंबित (भुगतान सत्यापन)' : 'Pending at Depot (payment verification)')}
            </strong>
            <span style={{ fontSize: '12px', color: '#3b82f6', marginTop: '2px', display: 'block' }}>
              {normStatus === 'CREATED'
                ? (isHindi ? 'डिपो आपके दस्तावेज़ों और पात्रता की जांच कर रहा है। स्वीकृत होते ही भुगतान बटन सक्रिय हो जाएगा।' : 'The depot is verifying your documents and entitlement. The payment button will be enabled once the demand is approved.')
                : (isHindi ? 'भुगतान प्राप्त हो चुका है। डिपो जांच कर यूआरसी को लोकल सप्लाई ऑर्डर जारी करेगा। अस्वीकृत होने पर भुगतान रिफंड किया जाएगा।' : 'Payment is received. The depot is verifying it and will issue the Local Supply Order to the URC. If the demand is rejected, your payment will be refunded.')}
            </span>
          </div>
        </div>
      )}

      {isApprovedAndPayable && demand.paymentStatus !== 'PENDING_VERIFICATION' && (
        <div className="alert-banner success mb-3" style={{ background: '#ecfdf5', border: '1px solid #86efac', color: '#065f46', padding: '12px 16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CheckCircle2 size={20} color="#16a34a" className="flex-shrink-0" />
          <div style={{ flex: 1 }}>
            <strong style={{ display: 'block', fontSize: '13px', color: '#15803d' }}>{isHindi ? 'डिपो द्वारा स्वीकृत — भुगतान सक्रिय' : 'Approved by Depot — payment enabled'}</strong>
            <span style={{ fontSize: '12px', color: '#166534', marginTop: '2px', display: 'block' }}>
              {isHindi
                ? 'आपकी मांग स्वीकृत है। रसीद अपलोड के साथ डायरेक्ट बैंक ट्रांसफर (NEFT/RTGS) से भुगतान करें, या बिना ऋण होने पर ऑनलाइन भुगतान करें।'
                : 'Your demand is approved. Pay via Direct Bank Transfer (NEFT/RTGS) with receipt upload, or online from the Payments page (only if no loan).'}
            </span>
          </div>
          <Button
            variant="primary"
            icon={CreditCard}
            size="sm"
            onClick={() => { setShowPaymentForm(true); setShowOnlineForm(false); }}
            style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 700, flexShrink: 0 }}
          >
            Pay Now / Submit Bank Transfer
          </Button>
          {!demand?.loan?.isLoan && (
            <Button
              variant="outline"
              icon={CreditCard}
              size="sm"
              onClick={() => { setShowOnlineForm(true); setShowPaymentForm(false); }}
              style={{ flexShrink: 0 }}
            >
              Pay Online
            </Button>
          )}
        </div>
      )}

      {demand.paymentStatus === 'PENDING_VERIFICATION' && (
        <div className="alert-banner info mb-3" style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', padding: '12px 16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Clock size={20} color="#2563eb" className="flex-shrink-0" />
          <div style={{ flex: 1 }}>
            <strong style={{ display: 'block', fontSize: '13px' }}>Payment Reference (UTR) Submitted — Awaiting Depot Finance Verification</strong>
            <span style={{ fontSize: '12px', color: '#3b82f6', marginTop: '2px', display: 'block' }}>
              Your transaction details have been received. Once the Depot Finance Officer confirms the funds, your Local Supply Order will be issued and handed over to URC for delivery.
            </span>
          </div>
        </div>
      )}

      {/* Main Grid: Left details & Right timeline */}
      <div className="grid-2-col gap-2 mb-3">
        {/* Left Column: Vehicle & Financial Breakdown */}
        <div className="left-col-stack flex-col gap-2">
          <Card title="Vehicle & Entitlement Summary">
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">Product Item:</span>
                <span className="font-semibold">{product.name || demand.productSnapshot?.name || demand.productName || 'AFD Item'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">AFD Category:</span>
                <span className="text-uppercase font-medium">{product.afdType || 'AFD-I'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'मात्रा:' : 'Quantity:'}</span>
                <span>{demand.quantity || 1} {isHindi ? 'इकाई' : 'Unit'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'चयनित रंग:' : 'Selected Colour:'}</span>
                <span>{demand.selectedColor || 'Standard'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'SKU / इंडेक्स:' : 'SKU / Index:'}</span>
                <span className="font-mono">{product.sku || demand.productSnapshot?.sku || 'N/A'}</span>
              </div>
              {demand.supplyOrderNo && (
                <div className="kv-row between small py-1">
                  <span className="muted">{isHindi ? 'सप्लाई ऑर्डर संख्या:' : 'Supply Order No:'}</span>
                  <span className="font-mono font-bold text-brand">{demand.supplyOrderNo}</span>
                </div>
              )}
            </div>
          </Card>

          <Card title={isHindi ? 'मूल्य एवं वित्तीय विवरण' : 'Price & Financial Breakdown'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'इकाई / रियायती मूल्य:' : 'Unit / Concession Price:'}</span>
                <span>₹ {Number(demand.unitPrice ?? demand.basePrice ?? demand.productSnapshot?.price ?? 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {demand.priceBreakup ? (
                <>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">GST ({demand.priceBreakup.gstPercent ?? 0}%):</span>
                    <span>
                      CGST ₹ {Number(demand.priceBreakup.cgst || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + SGST ₹ {Number(demand.priceBreakup.sgst || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">{t('checkout.summary.incidentalCharges')} ({demand.priceBreakup.incidentalPercent ?? 0}%):</span>
                    <span>₹ {Number(demand.priceBreakup.incidental || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </>
              ) : (
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">{isHindi ? 'लागू कर एवं शुल्क:' : 'Applicable Tax & Levies:'}</span>
                  <span>₹ {Number(demand.taxAmount || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'कुल स्वीकृत राशि:' : 'Total Sanction Amount:'}</span>
                <span className="h4 text-brand mb-0">
                  ₹ {Number(demand.totalAmount ?? demand.totalPrice ?? demand.netPayable ?? 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              {demand.loan?.isLoan && (
                <>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">{isHindi ? 'बैंक ऋण घटक:' : 'Bank Loan Component:'}</span>
                    <span className="font-semibold text-blue-800">
                      ₹ {Number(demand.loan.loanAmount || 0).toLocaleString(locale)} ({demand.loan.bankName || 'Bank'})
                    </span>
                  </div>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">{isHindi ? 'स्वयं भुगतान राशि:' : 'Net Self-Transfer:'}</span>
                    <span className="font-semibold text-slate-800">
                      ₹ {Number((demand.totalAmount ?? demand.totalPrice ?? 0) - (demand.loan.loanAmount || 0)).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </>
              )}
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'भुगतान स्थिति:' : 'Payment Status:'}</span>
                <span className={`font-semibold ${demand.paymentStatus === 'PAID' ? 'text-green' : 'text-saffron'}`}>
                  ● {paymentStatusLabel(demand.paymentStatus)}
                </span>
              </div>
            </div>
          </Card>

          <Card title={isHindi ? 'क्षेत्रीय आवंटन' : 'Regional Allocation'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted row align-center gap-1">
                  <Building size={14} /> {isHindi ? 'क्षेत्रीय डिपो:' : 'Regional Depot:'}
                </span>
                <span className="font-medium">{depot.name || (isHindi ? 'आवंटित डिपो' : 'Assigned Depot')} ({depot.city || depot.code || ''})</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted row align-center gap-1">
                  <Store size={14} /> {isHindi ? 'अधिकृत डीलर:' : 'Authorized Dealer:'}
                </span>
                <span className="font-medium">{dealer.name || (isHindi ? 'आवंटित डीलर' : 'Assigned Dealer')}</span>
              </div>
              <div className="kv-row between small py-1">
                <span className="muted row align-center gap-1">
                  <Store size={14} /> {isHindi ? 'संबद्ध यूआरसी:' : 'Serving URC:'}
                </span>
                <span className="font-medium">{urc.name || (isHindi ? 'सेवा यूआरसी' : 'Serving Canteen')}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Status Timeline & Actions */}
        <div className="right-col-stack flex-col gap-2">
          <Card title={isHindi ? 'आवेदन ट्रैकिंग समयरेखा' : 'Application Tracking Timeline'} subtitle={isHindi ? 'सीएसडी डिपो चरण स्थिति' : 'CSD Depot Milestone Status'}>
            <Timeline items={timelineItems} />
          </Card>

          {demand.remarks && (
            <Card title={isHindi ? 'आधिकारिक टिप्पणियां / नोट्स' : 'Official Remarks / Notes'}>
              <p className="text-sm text-slate-700 m-0">{demand.remarks}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
