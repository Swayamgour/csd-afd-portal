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
import { useTranslation } from '../../i18n/index.js';

const POLL_MS = 4000;
const MAX_POLLS = 30;
const TERMINAL_STATUSES = ['SUCCESS', 'FAILED', 'CANCELLED', 'REFUNDED', 'PARTIALLY_REFUNDED'];

export default function PaymentResult() {
  const [params] = useSearchParams();
  const { t, locale } = useTranslation();
  const urlStatus = String(params.get('status') || '').toUpperCase();
  const pending = readPendingPayment();

  const directPaymentId = params.get('paymentId') || pending?.paymentId || '';
  const urlPaymentNo = params.get('paymentNo') || pending?.paymentNo || '';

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
        setManualError(t('checkout.result.descriptions.unavailable'));
      }
      setPolls(0);
      setIsTerminal(false);
      await refetch();
    } catch (e) {
      setManualError(getErrorMessage(e, t('checkout.result.descriptions.unavailable')));
    }
  };

  const paymentNo = live?.paymentNo || urlPaymentNo || legacyMatch?.paymentNo || '';
  const demandId = live?.demandId || legacyMatch?.demandId?._id || legacyMatch?.demandId || pending?.demandId || '';
  const demandNo = live?.demandNo || legacyMatch?.demandId?.demandNo || '';
  const gateway = live?.gateway || live?.provider || legacyMatch?.provider || pending?.gateway || '';
  const gatewayTxnId = live?.gatewayTxnId || legacyMatch?.gatewayTxnId || '';
  const amount = Number(live?.amount ?? legacyMatch?.amount ?? 0);
  const txnDate = live?.paidAt || live?.initiatedAt || legacyMatch?.createdAt || null;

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
    success: t('checkout.result.titles.success'),
    failed: isFailed ? t('checkout.result.titles.failed') : t('checkout.result.titles.failedUnreadable'),
    refunded: t('checkout.result.titles.refunded'),
    unavailable: t('checkout.result.titles.unavailable'),
    pending: shouldPoll ? t('checkout.result.titles.pendingPolling') : t('checkout.result.titles.pendingIdle'),
    initiated: shouldPoll ? t('checkout.result.titles.initiatedPolling') : t('checkout.result.titles.initiatedIdle'),
  }[uiState];

  const stateDescription = {
    success: t('checkout.result.descriptions.success'),
    failed: isFailed
      ? live?.failureReason && live.failureReason !== 'SUPERSEDED'
        ? t('checkout.result.descriptions.failedWithReason', { reason: live.failureReason })
        : t('checkout.result.descriptions.failedGeneric')
      : t('checkout.result.descriptions.failedUnreadable'),
    refunded: t('checkout.result.descriptions.refunded'),
    unavailable: t('checkout.result.descriptions.unavailable'),
    pending: shouldPoll ? t('checkout.result.descriptions.pendingPolling') : t('checkout.result.descriptions.pendingIdle'),
    initiated: shouldPoll ? t('checkout.result.descriptions.initiatedPolling') : t('checkout.result.descriptions.initiatedIdle'),
  }[uiState];

  const statusLabel = status
    ? (t(`common.statuses.${status}`) !== `common.statuses.${status}` ? t(`common.statuses.${status}`) : status)
    : '';

  return (
    <div className="payment-result-page">
      <PageHeader
        title={t('checkout.result.pageTitle')}
        subtitle={t('checkout.result.pageSubtitle')}
        breadcrumbs={[
          { label: t('common.roles.beneficiary'), href: '/beneficiary/dashboard' },
          { label: t('common.sidebar.payments'), href: '/beneficiary/payments' },
          { label: t('checkout.result.pageTitle') },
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
            <div className="mb-3"><Loader variant="inline" size="sm" label={t('checkout.result.fetching')} /></div>
          )}

          {(paymentNo || demandNo || amount > 0 || gateway || status || gatewayTxnId || txnDate) && (
            <dl
              className="kv-list small"
              style={{ display: 'inline-grid', gridTemplateColumns: 'auto auto', gap: '.35rem 1.25rem', textAlign: 'left', marginBottom: '1rem' }}
            >
              {paymentNo && (<><dt className="muted">{t('checkout.result.paymentNo')}</dt><dd className="font-mono m-0">{paymentNo}</dd></>)}
              {(demandNo || demandId) && (
                <><dt className="muted">{t('checkout.result.demand')}</dt><dd className="font-mono m-0">{demandNo || demandId}</dd></>
              )}
              {gateway && (<><dt className="muted">{t('checkout.result.gateway')}</dt><dd className="m-0">{gatewayLabel(gateway)}</dd></>)}
              {amount > 0 && (<><dt className="muted">{t('checkout.result.amount')}</dt><dd className="m-0 font-semibold">₹ {amount.toLocaleString(locale)}</dd></>)}
              {gatewayTxnId && (
                <><dt className="muted">{t('checkout.result.gatewayTxnRef')}</dt><dd className="font-mono m-0">{gatewayTxnId}</dd></>
              )}
              {txnDate && (
                <>
                  <dt className="muted">{t('checkout.result.date')}</dt>
                  <dd className="m-0">{new Date(txnDate).toLocaleString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
                </>
              )}
              {status && (<><dt className="muted">{t('checkout.result.verifiedStatus')}</dt><dd className="font-mono m-0">{statusLabel}</dd></>)}
            </dl>
          )}

          {manualError && (
            <div className="alert-banner error small mb-2 row align-center justify-center gap-1" role="alert">
              <AlertCircle size={16} /> <span>{manualError}</span>
            </div>
          )}
          {statusError && !manualError && (
            <div className="alert-banner warning small mb-2 row align-center justify-center gap-1" role="alert">
              <AlertCircle size={16} /> <span>{getErrorMessage(statusError, t('checkout.result.descriptions.unavailable'))}</span>
            </div>
          )}
          {!loadingLegacy && !paymentId && (
            <p className="small muted">{t('checkout.result.noPaymentId')}</p>
          )}

          <div className="row gap-1 justify-center flex-wrap mt-2">
            {!settled && paymentId && (
              <Button variant="outline" onClick={checkNow} loading={reverifying} icon={RefreshCw}>
                {t('checkout.result.checkNow')}
              </Button>
            )}
            {isFailed && demandId && (
              <Link to={`/beneficiary/demands/${demandId}`} className="btn">{t('checkout.result.retryPayment')}</Link>
            )}
            {demandId && (
              <Link to={`/beneficiary/demands/${demandId}`} className={isSuccess ? 'btn' : 'btn out'}>
                {t('checkout.result.viewDemand')}
              </Link>
            )}
            <Link to="/beneficiary/payments" className="btn out">{t('checkout.result.goPayments')}</Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
