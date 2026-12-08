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

const isDirectTransferRow = (row) =>
  String(row?.provider || '').toUpperCase() === 'DIRECT_TRANSFER' ||
  String(row?.method || '').toUpperCase() === 'DIRECT_BANK_TRANSFER';

const onlineStatusBadge = (status) => {
  const s = String(status || '').toUpperCase();
  if (s === 'SUCCESS') return <StatusBadge status="VERIFIED" label="Paid & Verified" />;
  if (s === 'INITIATED') return <StatusBadge status="PENDING" label="Initiated" />;
  if (s === 'PENDING') return <StatusBadge status="PENDING" label="Pending Verification" />;
  return <StatusBadge status={s} />;
};

const directStatusBadge = (status) => {
  const s = String(status || '').toUpperCase();
  if (s === 'SUCCESS' || s === 'VERIFIED') return <StatusBadge status="VERIFIED" label="Verified by Depot" />;
  if (s === 'INITIATED' || s === 'PENDING') return <StatusBadge status="PENDING" label="Awaiting Depot Verification" />;
  return <StatusBadge status={s} />;
};

export default function BeneficiaryPayments() {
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

  const onlineColumns = [
    {
      header: 'Payment No',
      accessor: '_id',
      render: (row) => (
        <span className="font-semibold text-brand font-mono">
          {row.paymentNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: 'Demand',
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-slate-700">
          {row.demandId?.demandNo || (typeof row.demandId === 'string' ? row.demandId.slice(-8).toUpperCase() : '—')}
        </span>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold text-slate-900">
          ₹ {Number(row.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Gateway',
      accessor: 'provider',
      render: (row) => <span className="font-medium">{gatewayLabel(row.provider)}</span>,
    },
    {
      header: 'Gateway Ref / Txn ID',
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
      header: 'Date',
      accessor: 'createdAt',
      render: (row) => new Date(row.paidAt || row.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => onlineStatusBadge(row.status),
    },
    {
      header: 'Action',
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
              <span>Status</span>
            </Link>
            {canRetry && (
              <Button size="sm" variant="primary" icon={RotateCcw} onClick={() => initiateOnlinePayment(eligibleDemand)}>
                Retry
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const directColumns = [
    {
      header: 'Payment No',
      accessor: '_id',
      render: (row) => (
        <span className="font-semibold text-brand font-mono">
          {row.paymentNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: 'Demand',
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-slate-700">
          {row.demandId?.demandNo || (typeof row.demandId === 'string' ? row.demandId.slice(-8).toUpperCase() : '—')}
        </span>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold text-slate-900">
          ₹ {Number(row.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Method',
      accessor: 'method',
      render: () => <span>Direct bank transfer (NEFT/RTGS)</span>,
    },
    {
      header: 'UTR Reference',
      accessor: 'utr',
      render: (row) => (
        <span className="font-mono small text-slate-700">
          {row.transferDetails?.self?.utrNumber || row.utr || row.gatewayTxnId || '—'}
        </span>
      ),
    },
    {
      header: 'Date',
      accessor: 'createdAt',
      render: (row) => new Date(row.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => directStatusBadge(row.status),
    },
    {
      header: 'Receipt',
      accessor: 'receipt',
      render: (row) => (
        row.transferDetails?.receiptUrl ? (
          <a className="btn sm out" href={row.transferDetails.receiptUrl} target="_blank" rel="noreferrer">
            <Download size={13} />
            <span>View receipt</span>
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
        title="Payments"
        subtitle="Pay for depot-approved demands and track online gateway payments separately from direct bank transfers."
        breadcrumbs={[
          { label: 'Beneficiary', href: '/beneficiary/dashboard' },
          { label: 'Payments' },
        ]}
        actions={
          <div className="row gap-1 align-center">
            <Link to="/beneficiary/demands">
              <Button variant="outline" size="sm">
                <FileText size={14} />
                <span>My Demands</span>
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
            <span className="small muted font-medium">Total Settled Payments</span>
            <CheckCircle2 size={18} className="text-green" />
          </div>
          <div className="h2 text-brand font-bold">
            ₹ {totalPaidAmount.toLocaleString('en-IN')}
          </div>
          <span className="micro muted">Verified online &amp; depot receipts</span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">Awaiting Beneficiary Payment</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="h2 text-ink font-bold">
            {pendingDemands.length}
          </div>
          <span className="micro text-amber-600 font-medium">
            {pendingDemands.length > 0 ? 'Action Required · Depot Sanction Granted' : 'All approved demands settled'}
          </span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">Payments Recorded</span>
            <Landmark size={18} className="text-blue-500" />
          </div>
          <div className="h2 text-ink font-bold">
            {payments.length}
          </div>
          <span className="micro muted">{onlinePayments.length} online · {directTransfers.length} direct transfers</span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm mb-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-1 minw-280 items-center gap-2 border border-slate-300 rounded px-3 py-2 bg-slate-50">
          <Search size={18} className="text-slate-400" />
          <input
            type="text"
            className="form-control"
            placeholder="Search by payment no, demand ref, UTR, or gateway..."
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
            <option value="All">All Statuses</option>
            <option value="SUCCESS">Success / Verified</option>
            <option value="INITIATED">Initiated / Pending</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>
          <button
            type="button"
            onClick={() => {
              refetchPayments();
              refetchDemands();
            }}
            className="p-2 border border-slate-300 rounded hover-bg-subtle text-slate-600 transition-colors"
            title="Refresh payments list"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {pendingDemands.length > 0 && (
        <Card
          title="Approved Demands Awaiting Payment"
          subtitle="Pay online via NSDL SurePay / SBIePay (no-loan demands), or submit NEFT/RTGS transfer details with receipt upload."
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
                      <span>Approved</span>
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 m-0">
                    {dem.productId?.name || dem.productSnapshot?.name || dem.productName || 'AFD Item'}
                  </h4>
                  <p className="small muted mb-0 mt-05">
                    Depot: <strong>{dem.depotId?.name || 'Regional Depot'}</strong> • Dealer: <strong>{dem.dealerId?.name || 'Authorized Dealership'}</strong>
                  </p>
                </div>

                <div className="row align-center gap-2 flex-wrap">
                  <div className="text-right">
                    <span className="micro muted block uppercase tracking-wider">Net Amount Payable</span>
                    <span className="h3 font-bold text-green block m-0">
                      ₹ {demandAmount(dem).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="row gap-1">
                    <Button
                      variant="primary"
                      icon={Upload}
                      onClick={() => initiateUtrUpload(dem)}
                      style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff', fontWeight: 600 }}
                    >
                      Bank Transfer Details
                    </Button>
                    {!isLoanDemand(dem) && (
                      <Button
                        variant="outline"
                        icon={CreditCard}
                        onClick={() => initiateOnlinePayment(dem)}
                      >
                        Pay Online
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 6a. Online Gateway Payments */}
      <Card
        title="Online Gateway Payments"
        subtitle="NSDL SurePay (NDML) & SBIePay transactions — confirmed directly with the gateway"
        className="mb-4"
      >
        <DataTable
          columns={onlineColumns}
          data={onlinePayments}
          loading={loading}
          emptyTitle="No online gateway payments"
          emptyText="Online payments initiated via NSDL SurePay or SBIePay will appear here."
        />
      </Card>

      {/* 6b. Direct Bank Transfers */}
      <Card
        title="Direct Bank Transfers (NEFT / RTGS)"
        subtitle="Offline bank transfer receipts verified manually by your regional depot"
      >
        <DataTable
          columns={directColumns}
          data={directTransfers}
          loading={loading}
          emptyTitle="No direct bank transfers"
          emptyText="Direct bank transfer submissions and uploaded receipts will appear here."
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
              showToast('success', 'Bank transfer details submitted. The depot will verify the receipt.');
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
              showToast('success', 'Payment successful. Demand submitted for depot processing.');
              refetchPayments();
              refetchDemands();
            }}
          />
        </div>
      )}
    </div>
  );
}
