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

export default function BeneficiaryDemandDetail() {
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

  if (isLoading) return <Loader label="Retrieving demand details from CSD database..." />;

  if (isError || !demand) {
    return (
      <EmptyState
        title="Demand Not Found"
        message={getErrorMessage(error, `The demand ${id} could not be located in records.`)}
        action={
          <Link to="/beneficiary/demands" className="btn btn-primary">
            Back to Demands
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
        date: new Date(h.at || h.changedAt || demand.createdAt).toLocaleDateString('en-IN'),
        status: i === demand.statusHistory.length - 1 ? 'current' : 'completed',
        note: h.note || h.comment || h.remarks || 'Status update logged',
      }))
    : [
        {
          step: 'Demand Created',
          date: new Date(demand.createdAt).toLocaleDateString('en-IN'),
          status: 'completed',
          note: `Demand No: ${demand.demandNo || demand._id}`,
        },
        {
          step: 'Treasury Payment',
          date: paymentDone ? 'Received' : 'Pending',
          status: paymentDone ? 'completed' : isPaymentPending ? 'current' : 'pending',
          note: paymentDone ? 'Payment received' : 'Awaiting payment',
        },
        {
          step: 'Depot Allocation & Supply Order',
          date: demand.supplyOrderNo ? 'Issued' : 'Pending',
          status: demand.supplyOrderNo ? 'completed' : 'pending',
          note: demand.supplyOrderNo || 'Pending on regional depot',
        },
        {
          step: 'Dealer Handover & Delivery',
          date: demand.status === 'COMPLETED' ? 'Completed' : 'Pending',
          status: demand.status === 'COMPLETED' ? 'completed' : 'pending',
          note: 'Final physical delivery',
        },
      ];

  return (
    <div className="demand-detail-page">
      <div className="mb-2">
        <Link to="/beneficiary/demands" className="row align-center gap-1 link small font-semibold">
          <ArrowLeft size={16} />
          Back to All Demands
        </Link>
      </div>

      <DemandRejectionBanner demand={demand} />

      <PageHeader
        title={`Demand Details · ${demand.demandNo || demand._id?.slice(-8).toUpperCase()}`}
        subtitle={`Submitted on ${new Date(demand.createdAt).toLocaleDateString('en-IN')}`}
        badge={<StatusBadge status={demand.status} />}
        actions={
          <div className="row gap-1 align-center">
            {/* <Button variant="outline" size="sm" onClick={() => refetch()} title="Refresh">
              <RefreshCw size={14} />
            </Button> */}
            {isApprovedAndPayable && (
              <Button
                variant="primary"
                icon={CreditCard}
                onClick={() => { setShowPaymentForm(!showPaymentForm); setShowOnlineForm(false); }}
                style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 700 }}
              >
                Pay Now / Submit Bank Transfer
              </Button>
            )}
            {canCancel(demand) && (
              <Button
                variant="ghost"
                className="text-danger"
                icon={XCircle}
                onClick={() => setShowCancelPrompt(!showCancelPrompt)}
              >
                Cancel Demand
              </Button>
            )}
          </div>
        }
      />

      {/* Inline Cancellation Confirmation Banner */}
      {showCancelPrompt && (
        <div className="alert-banner error mb-3 p-3 bg-red-50 border border-red-200 rounded flex items-center justify-between">
          <div>
            <strong className="text-bad-strong block">Are you sure you want to cancel Demand {demand.demandNo || demand._id}?</strong>
            <p className="text-xs text-red-700 m-0 mt-hair">This will withdraw the vehicle allocation from the regional depot. This operation cannot be undone.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowCancelPrompt(false)}>
              Keep Demand
            </Button>
            <Button variant="danger" size="sm" loading={isCancelling} onClick={handleCancel}>
              Confirm Cancellation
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
            <strong style={{ display: 'block', fontSize: '13px' }}>{normStatus === 'CREATED' ? 'Pending depot approval' : 'Pending at Depot (payment verification)'}</strong>
            <span style={{ fontSize: '12px', color: '#3b82f6', marginTop: '2px', display: 'block' }}>
              {normStatus === 'CREATED' ? 'The depot is verifying your documents and entitlement. The payment button will be enabled once the demand is approved.' : 'Payment is received. The depot is verifying it and will issue the Local Supply Order to the URC. If the demand is rejected, your payment will be refunded.'}
            </span>
          </div>
        </div>
      )}

      {isApprovedAndPayable && demand.paymentStatus !== 'PENDING_VERIFICATION' && (
        <div className="alert-banner success mb-3" style={{ background: '#ecfdf5', border: '1px solid #86efac', color: '#065f46', padding: '12px 16px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CheckCircle2 size={20} color="#16a34a" className="flex-shrink-0" />
          <div style={{ flex: 1 }}>
            <strong style={{ display: 'block', fontSize: '13px', color: '#15803d' }}>Approved by Depot — payment enabled</strong>
            <span style={{ fontSize: '12px', color: '#166534', marginTop: '2px', display: 'block' }}>
              Your demand is approved. Pay via Direct Bank Transfer (NEFT/RTGS) with receipt upload, or online from the Payments page (only if no loan).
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
                <span className="muted">Quantity:</span>
                <span>{demand.quantity || 1} Unit</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">Selected Colour:</span>
                <span>{demand.selectedColor || 'Standard'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">SKU / Index:</span>
                <span className="font-mono">{product.sku || demand.productSnapshot?.sku || 'N/A'}</span>
              </div>
              {demand.supplyOrderNo && (
                <div className="kv-row between small py-1">
                  <span className="muted">Supply Order No:</span>
                  <span className="font-mono font-bold text-brand">{demand.supplyOrderNo}</span>
                </div>
              )}
            </div>
          </Card>

          <Card title="Price & Financial Breakdown">
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">Unit / Concession Price:</span>
                <span>₹ {Number(demand.unitPrice ?? demand.basePrice ?? demand.productSnapshot?.price ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {demand.priceBreakup ? (
                <>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">GST ({demand.priceBreakup.gstPercent ?? 0}%):</span>
                    <span>
                      CGST ₹ {Number(demand.priceBreakup.cgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + SGST ₹ {Number(demand.priceBreakup.sgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">Incidental ({demand.priceBreakup.incidentalPercent ?? 0}%):</span>
                    <span>₹ {Number(demand.priceBreakup.incidental || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </>
              ) : (
                <div className="kv-row between small py-1 border-bottom">
                  <span className="muted">Applicable Tax & Levies:</span>
                  <span>₹ {Number(demand.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">Total Sanction Amount:</span>
                <span className="h4 text-brand mb-0">
                  ₹ {Number(demand.totalAmount ?? demand.totalPrice ?? demand.netPayable ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              {demand.loan?.isLoan && (
                <>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">Bank Loan Component:</span>
                    <span className="font-semibold text-blue-800">
                      ₹ {Number(demand.loan.loanAmount || 0).toLocaleString('en-IN')} ({demand.loan.bankName || 'Bank'})
                    </span>
                  </div>
                  <div className="kv-row between small py-1 border-bottom">
                    <span className="muted">Net Self-Transfer:</span>
                    <span className="font-semibold text-slate-800">
                      ₹ {Number((demand.totalAmount ?? demand.totalPrice ?? 0) - (demand.loan.loanAmount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </>
              )}
              <div className="kv-row between small py-1">
                <span className="muted">Payment Status:</span>
                <span className={`font-semibold ${demand.paymentStatus === 'PAID' ? 'text-green' : 'text-saffron'}`}>
                  ● {paymentStatusLabel(demand.paymentStatus)}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Regional Allocation">
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted row align-center gap-1">
                  <Building size={14} /> Regional Depot:
                </span>
                <span className="font-medium">{depot.name || 'Assigned Depot'} ({depot.city || depot.code || ''})</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted row align-center gap-1">
                  <Store size={14} /> Authorized Dealer:
                </span>
                <span className="font-medium">{dealer.name || 'Assigned Dealer'}</span>
              </div>
              <div className="kv-row between small py-1">
                <span className="muted row align-center gap-1">
                  <Store size={14} /> Serving URC:
                </span>
                <span className="font-medium">{urc.name || 'Serving Canteen'}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Status Timeline & Actions */}
        <div className="right-col-stack flex-col gap-2">
          <Card title="Application Tracking Timeline" subtitle="CSD Depot Milestone Status">
            <Timeline items={timelineItems} />
          </Card>

          {demand.remarks && (
            <Card title="Official Remarks / Notes">
              <p className="text-sm text-slate-700 m-0">{demand.remarks}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
