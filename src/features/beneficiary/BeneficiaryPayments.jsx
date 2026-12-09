import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard, Download, CheckCircle2, AlertCircle, RefreshCw, Search, Filter, FileText, Clock, Landmark, Upload, ExternalLink, RotateCcw
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import InlinePaymentCard from '../../components/common/InlinePaymentCard.jsx';
import OnlinePaymentCard from '../../components/common/OnlinePaymentCard.jsx';
import { useGetPaymentsQuery } from '../../redux/api/paymentApi.js';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { gatewayLabel } from '../../utils/gatewayCheckout.js';
import { isPayable, demandAmount } from '../../utils/demandStatus.js';
import { useTranslation } from '../../i18n/index.js';

const isDirectTransferRow = (row) =>
  String(row?.provider || '').toUpperCase() === 'DIRECT_TRANSFER' ||
  String(row?.method || '').toUpperCase() === 'DIRECT_BANK_TRANSFER';

export default function BeneficiaryPayments() {
  const { t, locale } = useTranslation();
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [utrModalOpen, setUtrModalOpen] = useState(false);
  const [selectedDemand, setSelectedDemand] = useState(null);
  const [toast, setToast] = useState({ type: '', message: '' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const {
    data: paymentsData,
    isLoading: loadingPayments,
    refetch: refetchPayments,
  } = useGetPaymentsQuery();

  const {
    data: demandsData,
    isLoading: loadingDemands,
    refetch: refetchDemands,
  } = useGetDemandsQuery();

  const payments = paymentsData?.items || [];
  const allDemands = demandsData?.items || [];

  const pendingDemands = useMemo(() => allDemands.filter(isPayable), [allDemands]);
  const payableDemandMap = useMemo(() => {
    const m = new Map();
    pendingDemands.forEach((d) => m.set(String(d._id || d.id), d));
    return m;
  }, [pendingDemands]);

  const paidDemandIds = useMemo(() => {
    const set = new Set();
    payments.forEach((p) => {
      if (String(p.status || '').toUpperCase() === 'SUCCESS') {
        const dId = typeof p.demandId === 'object' ? p.demandId?._id : p.demandId;
        if (dId) set.add(String(dId));
      }
    });
    return set;
  }, [payments]);

  const isLoanDemand = (d) => Boolean(d?.loan?.isLoan);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4000);
  };

  const initiateOnlinePayment = (dem) => {
    setSelectedDemand(dem);
    setPayModalOpen(true);
    setUtrModalOpen(false);
  };

  const initiateUtrUpload = (dem) => {
    setSelectedDemand(dem);
    setUtrModalOpen(true);
    setPayModalOpen(false);
  };

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (statusFilter !== 'All') {
        const pStatus = (p.status || '').toUpperCase();
        if (statusFilter === 'SUCCESS' && pStatus !== 'SUCCESS') return false;
        if (statusFilter === 'INITIATED' && !['INITIATED', 'PENDING'].includes(pStatus)) return false;
        if (statusFilter === 'FAILED' && pStatus !== 'FAILED') return false;
        if (statusFilter === 'REFUNDED' && !['REFUNDED', 'PARTIALLY_REFUNDED'].includes(pStatus)) return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const pId = String(p._id || '').toLowerCase();
      const pNo = String(p.paymentNo || '').toLowerCase();
      const dNo = String(p.demandId?.demandNo || p.demandId || '').toLowerCase();
      const ref = String(p.transferDetails?.self?.utrNumber || p.utr || p.gatewayTxnId || p.gatewayOrderId || '').toLowerCase();
      const gw = String(p.provider || p.method || '').toLowerCase();

      return pId.includes(q) || pNo.includes(q) || dNo.includes(q) || ref.includes(q) || gw.includes(q);
    });
  }, [payments, search, statusFilter]);

  const onlinePayments = useMemo(
    () => filteredPayments.filter((p) => !isDirectTransferRow(p)),
    [filteredPayments]
  );

  const directTransfers = useMemo(
    () => filteredPayments.filter((p) => isDirectTransferRow(p)),
    [filteredPayments]
  );

  const totalPaidAmount = useMemo(() => {
    return payments
      .filter((p) => (p.status || '').toUpperCase() === 'SUCCESS')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [payments]);

  const onlineStatusBadge = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'SUCCESS') return <StatusBadge status="VERIFIED" label={t('beneficiary.payments.paidVerified')} />;
    if (s === 'INITIATED') return <StatusBadge status="PENDING" label={t('beneficiary.payments.initiated')} />;
    if (s === 'PENDING') return <StatusBadge status="PENDING" label={t('beneficiary.payments.pendingVerification')} />;
    return <StatusBadge status={s} />;
  };

  const directStatusBadge = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'SUCCESS' || s === 'VERIFIED') return <StatusBadge status="VERIFIED" label={t('beneficiary.payments.verifiedByDepot')} />;
    if (s === 'INITIATED' || s === 'PENDING') return <StatusBadge status="PENDING" label={t('beneficiary.payments.awaitingDepotVerification')} />;
    return <StatusBadge status={s} />;
  };

  const onlineColumns = [
    {
      header: t('beneficiary.payments.colPaymentNo'),
      accessor: '_id',
      render: (row) => (
        <span className="font-semibold text-brand font-mono">
          {row.paymentNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colDemand'),
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-slate-700">
          {row.demandId?.demandNo || (typeof row.demandId === 'string' ? row.demandId.slice(-8).toUpperCase() : '—')}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colAmount'),
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold text-slate-900">
          ₹ {Number(row.amount || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colGateway'),
      accessor: 'provider',
      render: (row) => <span className="font-medium">{gatewayLabel(row.provider)}</span>,
    },
    {
      header: t('beneficiary.payments.colGatewayRef'),
      accessor: 'gatewayTxnId',
      render: (row) => (
        <div>
          <span className="font-mono small text-slate-700 block">
            {row.gatewayTxnId || row.gatewayOrderId || '—'}
          </span>
          {row.failureReason && row.failureReason !== 'SUPERSEDED' && row.status === 'FAILED' && (
            <span className="micro text-danger block">{row.failureReason}</span>
          )}
        </div>
      ),
    },
    {
      header: t('beneficiary.payments.colDate'),
      accessor: 'createdAt',
      render: (row) => new Date(row.paidAt || row.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }),
    },
    {
      header: t('beneficiary.payments.colStatus'),
      accessor: 'status',
      render: (row) => onlineStatusBadge(row.status),
    },
    {
      header: t('beneficiary.payments.colAction'),
      accessor: 'actions',
      render: (row) => {
        const dId = String(typeof row.demandId === 'object' ? row.demandId?._id : row.demandId || '');
        const eligibleDemand = dId ? payableDemandMap.get(dId) : null;
        const canRetry =
          String(row.status || '').toUpperCase() === 'FAILED' &&
          eligibleDemand &&
          !paidDemandIds.has(dId) &&
          !isLoanDemand(eligibleDemand);

        return (
          <div className="row gap-1 flex-wrap">
            <Link className="btn sm out" to={`/payments/result?paymentId=${row._id}`}>
              <ExternalLink size={13} />
              <span>{t('beneficiary.payments.viewStatusBtn')}</span>
            </Link>
            {canRetry && (
              <Button size="sm" variant="primary" icon={RotateCcw} onClick={() => initiateOnlinePayment(eligibleDemand)}>
                {t('beneficiary.payments.retryBtn')}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const directColumns = [
    {
      header: t('beneficiary.payments.colPaymentNo'),
      accessor: '_id',
      render: (row) => (
        <span className="font-semibold text-brand font-mono">
          {row.paymentNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colDemand'),
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-slate-700">
          {row.demandId?.demandNo || (typeof row.demandId === 'string' ? row.demandId.slice(-8).toUpperCase() : '—')}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colAmount'),
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold text-slate-900">
          ₹ {Number(row.amount || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colMethod'),
      accessor: 'method',
      render: () => <span>{t('common.gateways.DIRECT_BANK_TRANSFER')}</span>,
    },
    {
      header: t('beneficiary.payments.colUtrRef'),
      accessor: 'utr',
      render: (row) => (
        <span className="font-mono small text-slate-700">
          {row.transferDetails?.self?.utrNumber || row.utr || row.gatewayTxnId || '—'}
        </span>
      ),
    },
    {
      header: t('beneficiary.payments.colDate'),
      accessor: 'createdAt',
      render: (row) => new Date(row.createdAt).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }),
    },
    {
      header: t('beneficiary.payments.colStatus'),
      accessor: 'status',
      render: (row) => directStatusBadge(row.status),
    },
    {
      header: t('beneficiary.payments.colReceipt'),
      accessor: 'receipt',
      render: (row) => (
        row.transferDetails?.receiptUrl ? (
          <a className="btn sm out" href={row.transferDetails.receiptUrl} target="_blank" rel="noreferrer">
            <Download size={13} />
            <span>{t('beneficiary.payments.viewReceiptBtn')}</span>
          </a>
        ) : (
          <span className="muted small">—</span>
        )
      ),
    },
  ];

  const loading = loadingPayments || loadingDemands;

  return (
    <div className="beneficiary-payments-page">
      <PageHeader
        title={t('beneficiary.payments.title')}
        subtitle={t('beneficiary.payments.subtitle')}
        breadcrumbs={[
          { label: t('common.roles.beneficiary'), href: '/beneficiary/dashboard' },
          { label: t('beneficiary.payments.title') },
        ]}
        actions={
          <div className="row gap-1 align-center">
            <Link to="/beneficiary/demands">
              <Button variant="outline" size="sm">
                <FileText size={14} />
                <span>{t('beneficiary.payments.myDemands')}</span>
              </Button>
            </Link>
          </div>
        }
      />

      {toast.message && (
        <div
          className={`alert-banner ${toast.type === 'error' ? 'error bg-red-50 text-red-800' : 'success'} mb-3 small`}
          role="alert"
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="grid-3-col gap-2 mb-3">
        <div className="panel p-3 bg-white border border-slate-200 rounded-lg">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{t('beneficiary.payments.totalSettled')}</span>
            <CheckCircle2 size={18} className="text-green" />
          </div>
          <div className="h2 text-brand font-bold">
            ₹ {totalPaidAmount.toLocaleString(locale)}
          </div>
          <span className="micro muted">{t('beneficiary.payments.verifiedReceipts')}</span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{t('beneficiary.payments.awaitingPayment')}</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="h2 text-ink font-bold">
            {pendingDemands.length}
          </div>
          <span className="micro text-amber-600 font-medium">
            {pendingDemands.length > 0 ? t('beneficiary.payments.actionRequired') : t('beneficiary.payments.allSettled')}
          </span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{t('beneficiary.payments.paymentsRecorded')}</span>
            <Landmark size={18} className="text-blue-500" />
          </div>
          <div className="h2 text-ink font-bold">
            {payments.length}
          </div>
          <span className="micro muted">
            {t('beneficiary.payments.recordCounts', { online: onlinePayments.length, direct: directTransfers.length })}
          </span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm mb-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-1 minw-280 items-center gap-2 border border-slate-300 rounded px-3 py-2 bg-slate-50">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            className="form-control"
            placeholder={t('beneficiary.payments.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <Filter size={18} className="text-slate-500" />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">{t('beneficiary.payments.allStatuses')}</option>
            <option value="SUCCESS">{t('beneficiary.payments.statusSuccess')}</option>
            <option value="INITIATED">{t('beneficiary.payments.statusPending')}</option>
            <option value="FAILED">{t('beneficiary.payments.statusFailed')}</option>
            <option value="REFUNDED">{t('beneficiary.payments.statusRefunded')}</option>
          </select>
          <button
            type="button"
            onClick={() => {
              refetchPayments();
              refetchDemands();
            }}
            className="p-2 border border-slate-300 rounded hover-bg-subtle text-slate-600 transition-colors"
            title={t('common.actions.refresh')}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {pendingDemands.length > 0 && (
        <Card
          title={t('beneficiary.payments.awaitingTitle')}
          subtitle={t('beneficiary.payments.awaitingSubtitle')}
          className="mb-4"
          headerClassName="border-b pb-2"
        >
          <div className="flex-col gap-2">
            {pendingDemands.map((dem) => (
              <div
                key={dem._id || dem.id}
                className="panel p-3 between align-center flex-wrap gap-2 bg-slate-50 border border-slate-200 rounded-lg hover-border-brand transition-colors"
              >
                <div>
                  <div className="row align-center gap-1 mb-05">
                    <span className="font-mono font-bold text-brand small">
                      {dem.demandNo || dem._id?.slice(-8).toUpperCase()}
                    </span>
                    <span className="status-badge status-success" style={{ fontSize: '11px', padding: '2px 8px' }}>
                      <CheckCircle2 size={12} />
                      <span>{t('beneficiary.payments.approvedBadge')}</span>
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 m-0">
                    {dem.productId?.name || dem.productSnapshot?.name || dem.productName || 'AFD Item'}
                  </h4>
                  <p className="small muted mb-0 mt-05">
                    {dem.depotId?.name || 'Regional Depot'} • {dem.dealerId?.name || 'Authorized Dealership'}
                  </p>
                </div>

                <div className="row align-center gap-2 flex-wrap">
                  <div className="text-right">
                    <span className="micro muted block uppercase tracking-wider">{t('beneficiary.payments.netPayable')}</span>
                    <span className="h3 font-bold text-green block m-0">
                      ₹ {demandAmount(dem).toLocaleString(locale)}
                    </span>
                  </div>

                  <div className="row gap-1">
                    <Button
                      variant="primary"
                      icon={Upload}
                      onClick={() => initiateUtrUpload(dem)}
                      style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 600 }}
                    >
                      {t('beneficiary.payments.bankTransferBtn')}
                    </Button>
                    {!isLoanDemand(dem) && (
                      <Button
                        variant="outline"
                        icon={CreditCard}
                        onClick={() => initiateOnlinePayment(dem)}
                      >
                        {t('beneficiary.payments.payOnlineBtn')}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card
        title={t('beneficiary.payments.onlineTitle')}
        subtitle={t('beneficiary.payments.onlineSubtitle')}
        className="mb-4"
      >
        <DataTable
          columns={onlineColumns}
          data={onlinePayments}
          loading={loading}
          emptyTitle={t('beneficiary.payments.onlineEmptyTitle')}
          emptyText={t('beneficiary.payments.onlineEmptyText')}
        />
      </Card>

      <Card
        title={t('beneficiary.payments.directTitle')}
        subtitle={t('beneficiary.payments.directSubtitle')}
      >
        <DataTable
          columns={directColumns}
          data={directTransfers}
          loading={loading}
          emptyTitle={t('beneficiary.payments.directEmptyTitle')}
          emptyText={t('beneficiary.payments.directEmptyText')}
        />
      </Card>

      {utrModalOpen && selectedDemand && (
        <div className="mt-4">
          <InlinePaymentCard
            demand={selectedDemand}
            onCancel={() => {
              setUtrModalOpen(false);
              setSelectedDemand(null);
            }}
            onPaymentSubmitted={() => {
              setUtrModalOpen(false);
              setSelectedDemand(null);
              showToast('success', t('beneficiary.payments.bankSubmitSuccess'));
              refetchDemands();
              refetchPayments();
            }}
          />
        </div>
      )}

      {payModalOpen && selectedDemand && (
        <div className="mt-4">
          <OnlinePaymentCard
            demand={selectedDemand}
            onCancel={() => {
              setPayModalOpen(false);
              setSelectedDemand(null);
            }}
            onPaid={() => {
              setPayModalOpen(false);
              setSelectedDemand(null);
              showToast('success', t('beneficiary.payments.onlineSuccess'));
              refetchPayments();
              refetchDemands();
            }}
          />
        </div>
      )}
    </div>
  );
}
