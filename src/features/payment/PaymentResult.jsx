import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2, XCircle, Clock, RefreshCw, AlertCircle
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import {
  useGetPaymentsQuery,
  useGetPaymentStatusQuery,
  useReverifyGatewayPaymentMutation,
} from '../../redux/api/paymentApi.js';
import { readPendingPayment, clearPendingPayment, gatewayLabel } from '../../utils/gatewayCheckout.js';
import { getErrorMessage } from '../../utils/apiError.js';
import Loader from '../../components/common/Loader.jsx';

/**
 * Payment Result Page: /payments/result?paymentId=... (legacy: ?paymentNo=...)
 * The `status` query parameter from browser redirect is only informational — never trusted for money.
 * Authoritative state is always fetched and polled from GET /api/v1/payments/:paymentId/status.
 */
const POLL_MS = 4000;
const MAX_POLLS = 30; // ~2 minutes
const TERMINAL_STATUSES = ['SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED'];

export default function PaymentResult() {
  const [params] = useSearchParams();
  const urlStatus = String(params.get('status') || '').toUpperCase();
  const pending = readPendingPayment();

  const directPaymentId = params.get('paymentId') || pending?.paymentId || '';
  const urlPaymentNo = params.get('paymentNo') || pending?.paymentNo || '';

  // Legacy fallback only when old redirect URL lacks paymentId
  const { data: legacyList, isLoading: loadingLegacy } = useGetPaymentsQuery(undefined, {
    skip: Boolean(directPaymentId) || !urlPaymentNo,
  });
  const legacyMatch = !directPaymentId && urlPaymentNo
    ? (legacyList?.items || []).find((p) => p.paymentNo === urlPaymentNo)
    : null;
  const paymentId = directPaymentId || legacyMatch?._id || '';

  const [polls, setPolls] = useState(0);
  const [isTerminal, setIsTerminal] = useState(false);
  const [isMounted, setIsMounted] = useState(true);
  const [manualError, setManualError] = useState('');
  const [reverify, { isLoading: reverifying }] = useReverifyGatewayPaymentMutation();
  const lastUpdatedRef = useRef('');

  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  const shouldPoll = Boolean(paymentId && isMounted && !isTerminal && polls < MAX_POLLS);

  const {
    data: live,
    isLoading: loadingStatus,
    error: statusError,
    refetch,
  } = useGetPaymentStatusQuery(paymentId, {
    skip: !paymentId,
    pollingInterval: shouldPoll ? POLL_MS : 0,
    refetchOnMountOrArgChange: true,
  });

  const status = String(live?.status || legacyMatch?.status || '').toUpperCase();
  const isSuccess = status === 'SUCCESS';
  const isFailed = ['FAILED', 'CANCELLED'].includes(status);
  const isRefunded = ['REFUNDED', 'PARTIALLY_REFUNDED'].includes(status);
  const settled = TERMINAL_STATUSES.includes(status);
  const verifyUnavailable = Boolean(live?.verifyUnavailable || statusError);

  useEffect(() => {
    if (!live) return;
    const marker = `${live.status}:${live.verifyAttempts ?? 0}:${live.verifiedAt || ''}`;
    if (marker !== lastUpdatedRef.current) {
      lastUpdatedRef.current = marker;
      setPolls((n) => n + 1);
    }
  }, [live]);

  useEffect(() => {
    if (settled) {
      setIsTerminal(true);
      clearPendingPayment();
    }
  }, [settled]);

  const checkNow = async () => {
    if (!paymentId) return;
    setManualError('');
    try {
      const res = await reverify(paymentId).unwrap();
      if (res?.verifyUnavailable || res?.result === 'VERIFY_UNAVAILABLE') {
        setManualError('Gateway status verification is temporarily unavailable. Please try again in a moment.');
      }
      setPolls(0);
      setIsTerminal(false);
      await refetch();
    } catch (e) {
      setManualError(getErrorMessage(e, 'Could not verify payment status right now. Please try again shortly.'));
    }
  };

  const paymentNo = live?.paymentNo || urlPaymentNo || legacyMatch?.paymentNo || '';
  const demandId = live?.demandId || legacyMatch?.demandId?._id || legacyMatch?.demandId || pending?.demandId || '';
  const demandNo = live?.demandNo || legacyMatch?.demandId?.demandNo || '';
  const gateway = live?.gateway || live?.provider || legacyMatch?.provider || pending?.gateway || '';
  const gatewayTxnId = live?.gatewayTxnId || legacyMatch?.gatewayTxnId || '';
  const amount = Number(live?.amount ?? legacyMatch?.amount ?? 0);
  const txnDate = live?.paidAt || live?.initiatedAt || legacyMatch?.createdAt || null;

  // Determine 5 explicit states strictly from backend status (never URL status=SUCCESS)
  let uiState = 'initiated';
  if (!paymentId && !loadingLegacy && urlStatus === 'ERROR') {
    uiState = 'failed';
  } else if (isSuccess) {
    uiState = 'success';
  } else if (isFailed || (!paymentId && urlStatus === 'ERROR')) {
    uiState = 'failed';
  } else if (isRefunded) {
    uiState = 'refunded';
  } else if (verifyUnavailable) {
    uiState = 'unavailable';
  } else if (status === 'PENDING') {
    uiState = 'pending';
  } else if (status === 'INITIATED') {
    uiState = 'initiated';
  } else if (urlStatus === 'ERROR') {
    uiState = 'unavailable';
  }

  const stateTitle = {
    success: 'Payment successful',
    failed: isFailed ? 'Payment failed' : 'We could not read the gateway response',
    refunded: 'Payment refunded',
    unavailable: 'Payment verification temporarily unavailable',
    pending: shouldPoll ? 'Payment verification pending…' : 'Payment verification taking longer than usual',
    initiated: shouldPoll ? 'Payment initiated — confirming with gateway…' : 'Payment initiated — confirmation pending',
  }[uiState];

  const stateDescription = {
    success: 'The gateway has confirmed your payment. Your demand has moved to the depot, which will review and issue the Supply Order.',
    failed: isFailed
      ? live?.failureReason && live.failureReason !== 'SUPERSEDED'
        ? `Gateway reported: ${live.failureReason}. No amount is captured for this demand; if debited, it will be reversed by your bank. You may retry payment.`
        : 'The payment did not complete. If any money was debited, it will be refunded automatically by your bank. You may try again.'
      : 'We could not verify this callback response. Do not pay again immediately — check your payment history first.',
    refunded: 'This payment has been refunded.',
    unavailable: 'We could not reach the gateway status service right now. Do not pay again — click "Check status now" in a minute or check Payment History.',
    pending: shouldPoll
      ? 'We are polling the payment gateway to verify this transaction. Please stay on this page and do not pay again.'
      : 'The gateway is still processing confirmation. Our reconciliation job will update your payment automatically — please do not pay again.',
    initiated: shouldPoll
      ? 'Your payment request has been initiated. Checking with the payment gateway now — please wait.'
      : 'Payment status is still awaiting confirmation from the gateway. Do not pay again; check status shortly.',
  }[uiState];

  return (
    <div className="payment-result-page">
      <PageHeader
        title="Payment status"
        subtitle="Authoritative status is confirmed directly with the payment gateway."
        breadcrumbs={[
          { label: 'Beneficiary', href: '/beneficiary/dashboard' },
          { label: 'Payments', href: '/beneficiary/payments' },
          { label: 'Status' },
        ]}
      />

      <Card>
        <div className="text-center" style={{ padding: '1.5rem 1rem' }} role="status" aria-live="polite">
          {uiState === 'success' && <CheckCircle2 size={56} color="#16a34a" aria-hidden />}
          {uiState === 'failed' && <XCircle size={56} color="#dc2626" aria-hidden />}
          {uiState === 'unavailable' && <AlertCircle size={52} color="#d97706" aria-hidden />}
          {(uiState === 'pending' || uiState === 'initiated' || uiState === 'refunded') && (
            shouldPoll && !settled
              ? <Loader variant="inline" size="lg" />
              : <Clock size={52} color="#d97706" aria-hidden />
          )}

          <h2 className="h2 mt-2 mb-1">{stateTitle}</h2>

          <p className="muted mb-3" style={{ maxWidth: 560, margin: '0 auto 1rem' }}>
            {stateDescription}
          </p>

          {loadingStatus && !live && paymentId && (
            <div className="mb-3"><Loader variant="inline" size="sm" label="Fetching verified status…" /></div>
          )}

          {(paymentNo || demandNo || amount > 0 || gateway || status || gatewayTxnId || txnDate) && (
            <dl
              className="kv-list small"
              style={{ display: 'inline-grid', gridTemplateColumns: 'auto auto', gap: '.35rem 1.25rem', textAlign: 'left', marginBottom: '1rem' }}
            >
              {paymentNo && (<><dt className="muted">Payment no.</dt><dd className="font-mono m-0">{paymentNo}</dd></>)}
              {(demandNo || demandId) && (
                <><dt className="muted">Demand</dt><dd className="font-mono m-0">{demandNo || demandId}</dd></>
              )}
              {gateway && (<><dt className="muted">Gateway</dt><dd className="m-0">{gatewayLabel(gateway)}</dd></>)}
              {amount > 0 && (<><dt className="muted">Amount</dt><dd className="m-0 font-semibold">₹ {amount.toLocaleString('en-IN')}</dd></>)}
              {gatewayTxnId && (
                <><dt className="muted">Gateway Txn Ref</dt><dd className="font-mono m-0">{gatewayTxnId}</dd></>
              )}
              {txnDate && (
                <>
                  <dt className="muted">Date</dt>
                  <dd className="m-0">{new Date(txnDate).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
                </>
              )}
              {status && (<><dt className="muted">Verified Status</dt><dd className="font-mono m-0">{status}</dd></>)}
            </dl>
          )}

          {manualError && (
            <div className="alert-banner error small mb-2 row align-center justify-center gap-1" role="alert">
              <AlertCircle size={16} /> <span>{manualError}</span>
            </div>
          )}
          {statusError && !manualError && (
            <div className="alert-banner warning small mb-2 row align-center justify-center gap-1" role="alert">
              <AlertCircle size={16} /> <span>{getErrorMessage(statusError, 'Unable to reach status endpoint.')}</span>
            </div>
          )}
          {!loadingLegacy && !paymentId && (
            <p className="small muted">No payment ID was found for this session. Open Payments to review your transaction history.</p>
          )}

          <div className="row gap-1 justify-center flex-wrap mt-2">
            {!settled && paymentId && (
              <Button variant="outline" onClick={checkNow} loading={reverifying} icon={RefreshCw}>
                Check status now
              </Button>
            )}
            {isFailed && demandId && (
              <Link to={`/beneficiary/demands/${demandId}`} className="btn">Retry payment</Link>
            )}
            {demandId && (
              <Link to={`/beneficiary/demands/${demandId}`} className={isSuccess ? 'btn' : 'btn out'}>
                View demand
              </Link>
            )}
            <Link to="/beneficiary/payments" className="btn out">Go to Payments</Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
