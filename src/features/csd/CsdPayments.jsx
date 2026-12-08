import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, CheckCircle2, Search, RefreshCw, RotateCcw, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import { gatewayLabel } from '../../utils/gatewayCheckout.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { useGetPaymentsQuery, useReverifyGatewayPaymentMutation } from '../../redux/api/paymentApi.js';
import Loader from '../../components/common/Loader.jsx';

export default function CsdPayments() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const [notice, setNotice] = useState({ type: '', text: '' });

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (searchTerm) p.q = searchTerm;
    return p;
  }, [statusFilter, searchTerm]);

  const { data: paymentsData, isLoading, isFetching, refetch } = useGetPaymentsQuery(queryParams);
  const [reverifyPayment, { isLoading: isVerifying }] = useReverifyGatewayPaymentMutation();

  const payments = useMemo(() => {
    return paymentsData?.items || (Array.isArray(paymentsData) ? paymentsData : []);
  }, [paymentsData]);

  const kpiStats = useMemo(() => {
    const total = payments.length;
    const success = payments.filter((p) => p.status === 'SUCCESS' || p.status === 'VERIFIED').length;
    const totalAmt = payments
      .filter((p) => p.status === 'SUCCESS' || p.status === 'VERIFIED')
      .reduce((acc, p) => acc + (p.amount || 0), 0);
    const pending = payments.filter((p) => p.status === 'INITIATED' || p.status === 'PENDING').length;

    return [
      { title: 'Total Transactions', value: total, subtitle: 'All Payment Gateways' },
      { title: 'Realized & Reconciled', value: success, subtitle: `${total > 0 ? Math.round((success / total) * 100) : 0}% Realization Rate` },
      { title: 'Treasury Volume', value: formatCurrency(totalAmt, 2), subtitle: 'Verified Receipts' },
      { title: 'Pending Settlement', value: pending, subtitle: 'In Clearance' },
    ];
  }, [payments]);

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice({ type: '', text: '' }), 6000);
  };

  const handleVerify = async (payment) => {
    try {
      const out = await reverifyPayment(payment._id || payment.id).unwrap();
      if (out?.verifyUnavailable || out?.result === 'VERIFY_UNAVAILABLE') {
        showNotice('error', `Gateway status verification unavailable right now for ${payment.paymentNo || payment._id}. Check gateway query configuration or retry later.`);
      } else {
        showNotice('success', `Transaction ${payment.paymentNo || payment._id} verified with gateway (${out?.status || 'UPDATED'}).`);
      }
      refetch();
    } catch (err) {
      showNotice('error', getErrorMessage(err, 'Failed to verify gateway transaction.'));
    }
  };

  const columns = [
    {
      header: 'Receipt / Payment No',
      accessor: 'paymentNo',
      render: (row) => <span className="font-mono font-bold text-brand">{row.paymentNo || row._id?.slice(-8)}</span>,
    },
    {
      header: 'Demand Ref',
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-700">
          {row.demandId?.demandNo || row.demandNo || 'N/A'}
        </span>
      ),
    },
    {
      header: 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (row) => (
        <div>
          <span className="font-semibold text-xs block text-ink">
            {row.beneficiaryId?.name || row.beneficiaryId?.fullName || 'Applicant'}
          </span>
          <span className="text-tiny text-muted font-mono">
            {row.beneficiaryId?.cardId || row.beneficiaryId?.serviceNumber || ''}
          </span>
        </div>
      ),
    },
    {
      header: 'Amount Realized',
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold font-mono text-xs text-green-700">
          {formatCurrency(row.amount, 2)}
        </span>
      ),
    },
    {
      header: 'Channel & Gateway Ref',
      accessor: 'method',
      render: (row) => (
        <div>
          <span className="badge-pill badge-outline badge-sm uppercase text-tiny font-mono">
            {row.provider ? gatewayLabel(row.provider) : row.method || 'ONLINE'}
          </span>
          <div className="text-tiny font-mono text-slate-500 mt-hair">
            {row.transferDetails?.self?.utrNumber || row.gatewayTxnId || row.gatewayOrderId || 'Direct Treasury'}
          </div>
          {row.gatewayOrderId && row.gatewayTxnId && (
            <div className="text-tiny font-mono text-slate-400">
              Ord: {row.gatewayOrderId}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Transaction Date',
      accessor: 'createdAt',
      render: (row) => <span className="text-xs text-muted font-mono">{formatDate(row.paidAt || row.createdAt)}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <Badge variant={row.status === 'SUCCESS' || row.status === 'VERIFIED' ? 'success' : row.status === 'FAILED' ? 'danger' : row.status === 'REFUNDED' || row.status === 'PARTIALLY_REFUNDED' ? 'info' : 'warning'}>
          {row.status}
        </Badge>
      ),
    },
    {
      header: 'Reconciliation',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            className="csd-btn-action-view"
            onClick={() => navigate(`/csd/payments/${row._id || row.id}`)}
            title="Inspect Payment Details"
          >
            <Eye size={13} /> View
          </button>
          {['SUCCESS', 'VERIFIED'].includes(row.status) ? (
            <span className="csd-badge-active" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle2 size={13} /> Reconciled
            </span>
          ) : ['REFUNDED', 'PARTIALLY_REFUNDED'].includes(row.status) ? (
            <span className="text-tiny text-slate-600 font-medium">{row.status.replace('_', ' ')}</span>
          ) : ['SBIEPAY', 'NDML'].includes(String(row.provider || '').toUpperCase()) ? (
            <button
              type="button"
              className="csd-btn-action-edit"
              onClick={() => handleVerify(row)}
              disabled={isVerifying}
              title="Verify & Reconcile against Gateway"
            >
              {isVerifying ? <Loader variant="inline" size="sm" /> : <RotateCcw size={13} />}
              <span>Verify & Reconcile</span>
            </button>
          ) : (
            <span className="text-tiny text-muted font-medium">Awaiting Depot</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="csd-payments-page space-y-6">
      <PageHeader
        title="National Treasury & Cyber Payment Directorate"
        subtitle="Daily automated reconciliation of Bharatkosh, Cyber Treasury, and institutional defense remittances."
        breadcrumbs={[
          { label: 'Portal Administration', href: '/admin/dashboard' },
          { label: 'Payment Registry' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Refresh Transactions"
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? 'Syncing...' : 'Sync Payments'}
          </Button>
        }
      />

      {notice.text && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
          role="alert"
        >
          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${notice.type === 'error' ? 'text-red-600' : 'text-emerald-600'}`} />
          <span>{notice.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        {kpiStats.map((kpi, idx) => (
          <StatCard
            key={idx}
            title={kpi.title}
            value={kpi.value}
            subtitle={kpi.subtitle}
          />
        ))}
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <div className="flex flex-col bar-row items-center justify-between gap-4 p-2">
          <div className="relative w-full bar-search">
            <Search className="absolute left-3 icon-center-y h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Payment No, Demand, or UTR..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full bar-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-control"
            >
              <option value="">All Payment Statuses</option>
              <option value="SUCCESS">Success / Verified</option>
              <option value="INITIATED">Initiated</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
            </select>

            {(statusFilter || searchTerm) && (
              <button
                onClick={() => {
                  setStatusFilter('');
                  setSearchTerm('');
                }}
                className="text-xs text-rose-600 hover-text-bad font-medium px-2 py-1 rounded"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Table */}
      <Card title="Payment & Treasury Transactions" subtitle={`Showing ${payments.length} transactions from database`}>
        {isLoading ? (
          <Loader label="Loading transactions from server" />
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CreditCard className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">No payment transactions match filter</p>
            <p className="text-xs text-slate-400 mt-1">Try clearing your filters</p>
          </div>
        ) : (
          <DataTable columns={columns} data={payments} />
        )}
      </Card>

    </div>
  );
}
