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
import { useTranslation } from '../../i18n/index.js';

export default function CsdPayments() {
  const { isHindi } = useTranslation();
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
      { title: isHindi ? 'कुल लेनदेन' : 'Total Transactions', value: total, subtitle: isHindi ? 'सभी भुगतान गेटवे' : 'All Payment Gateways' },
      { title: isHindi ? 'प्राप्त व समायोजित' : 'Realized & Reconciled', value: success, subtitle: isHindi ? `${total > 0 ? Math.round((success / total) * 100) : 0}% प्राप्ति दर` : `${total > 0 ? Math.round((success / total) * 100) : 0}% Realization Rate` },
      { title: isHindi ? 'कोषागार राशि' : 'Treasury Volume', value: formatCurrency(totalAmt, 2), subtitle: isHindi ? 'सत्यापित रसीदें' : 'Verified Receipts' },
      { title: isHindi ? 'निपटान लंबित' : 'Pending Settlement', value: pending, subtitle: isHindi ? 'समाशोधन में' : 'In Clearance' },
    ];
  }, [payments, isHindi]);

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice({ type: '', text: '' }), 6000);
  };

  const handleVerify = async (payment) => {
    try {
      const out = await reverifyPayment(payment._id || payment.id).unwrap();
      if (out?.verifyUnavailable || out?.result === 'VERIFY_UNAVAILABLE') {
        showNotice(
          'error',
          isHindi
            ? `${payment.paymentNo || payment._id} के लिए गेटवे स्थिति सत्यापन अभी अनुपलब्ध है। गेटवे क्वेरी कॉन्फ़िगरेशन जांचें या बाद में पुनः प्रयास करें।`
            : `Gateway status verification unavailable right now for ${payment.paymentNo || payment._id}. Check gateway query configuration or retry later.`
        );
      } else {
        showNotice(
          'success',
          isHindi
            ? `लेनदेन ${payment.paymentNo || payment._id} गेटवे से सत्यापित हो गया (${out?.status || 'UPDATED'})।`
            : `Transaction ${payment.paymentNo || payment._id} verified with gateway (${out?.status || 'UPDATED'}).`
        );
      }
      refetch();
    } catch (err) {
      showNotice('error', getErrorMessage(err, isHindi ? 'गेटवे लेनदेन सत्यापित करने में विफल।' : 'Failed to verify gateway transaction.'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'रसीद / भुगतान सं.' : 'Receipt / Payment No',
      accessor: 'paymentNo',
      render: (row) => <span className="font-mono font-bold text-brand">{row.paymentNo || row._id?.slice(-8)}</span>,
    },
    {
      header: isHindi ? 'मांग संदर्भ' : 'Demand Ref',
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-700">
          {row.demandId?.demandNo || row.demandNo || 'N/A'}
        </span>
      ),
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (row) => (
        <div>
          <span className="font-semibold text-xs block text-ink">
            {row.beneficiaryId?.name || row.beneficiaryId?.fullName || (isHindi ? 'आवेदक' : 'Applicant')}
          </span>
          <span className="text-tiny text-muted font-mono">
            {row.beneficiaryId?.cardId || row.beneficiaryId?.serviceNumber || ''}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'प्राप्त राशि' : 'Amount Realized',
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold font-mono text-xs text-green-700">
          {formatCurrency(row.amount, 2)}
        </span>
      ),
    },
    {
      header: isHindi ? 'चैनल व गेटवे संदर्भ' : 'Channel & Gateway Ref',
      accessor: 'method',
      render: (row) => (
        <div>
          <span className="badge-pill badge-outline badge-sm uppercase text-tiny font-mono">
            {row.provider ? gatewayLabel(row.provider) : row.method || 'ONLINE'}
          </span>
          <div className="text-tiny font-mono text-slate-500 mt-hair">
            {row.transferDetails?.self?.utrNumber || row.gatewayTxnId || row.gatewayOrderId || (isHindi ? 'प्रत्यक्ष कोषागार' : 'Direct Treasury')}
          </div>
          {row.gatewayOrderId && row.gatewayTxnId && (
            <div className="text-tiny font-mono text-slate-400">
              {isHindi ? 'ऑर्डर:' : 'Ord:'} {row.gatewayOrderId}
            </div>
          )}
        </div>
      ),
    },
    {
      header: isHindi ? 'लेनदेन दिनांक' : 'Transaction Date',
      accessor: 'createdAt',
      render: (row) => <span className="text-xs text-muted font-mono">{formatDate(row.paidAt || row.createdAt)}</span>,
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => (
        <Badge variant={row.status === 'SUCCESS' || row.status === 'VERIFIED' ? 'success' : row.status === 'FAILED' ? 'danger' : row.status === 'REFUNDED' || row.status === 'PARTIALLY_REFUNDED' ? 'info' : 'warning'}>
          {row.status}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'समायोजन' : 'Reconciliation',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            className="csd-btn-action-view"
            onClick={() => navigate(`/csd/payments/${row._id || row.id}`)}
            title={isHindi ? 'भुगतान विवरण देखें' : 'Inspect Payment Details'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
          {['SUCCESS', 'VERIFIED'].includes(row.status) ? (
            <span className="csd-badge-active" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <CheckCircle2 size={13} /> {isHindi ? 'समायोजित' : 'Reconciled'}
            </span>
          ) : ['REFUNDED', 'PARTIALLY_REFUNDED'].includes(row.status) ? (
            <span className="text-tiny text-slate-600 font-medium">{row.status.replace('_', ' ')}</span>
          ) : ['SBIEPAY', 'NDML'].includes(String(row.provider || '').toUpperCase()) ? (
            <button
              type="button"
              className="csd-btn-action-edit"
              onClick={() => handleVerify(row)}
              disabled={isVerifying}
              title={isHindi ? 'गेटवे से सत्यापित व समायोजित करें' : 'Verify & Reconcile against Gateway'}
            >
              {isVerifying ? <Loader variant="inline" size="sm" /> : <RotateCcw size={13} />}
              <span>{isHindi ? 'सत्यापित व समायोजित करें' : 'Verify & Reconcile'}</span>
            </button>
          ) : (
            <span className="text-tiny text-muted font-medium">{isHindi ? 'डिपो प्रतीक्षित' : 'Awaiting Depot'}</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="csd-payments-page space-y-6">
      <PageHeader
        title={isHindi ? 'राष्ट्रीय कोषागार एवं साइबर भुगतान निदेशालय' : 'National Treasury & Cyber Payment Directorate'}
        subtitle={isHindi ? 'भारतकोश, साइबर कोषागार और संस्थागत रक्षा प्रेषणों का दैनिक स्वचालित समायोजन।' : 'Daily automated reconciliation of Bharatkosh, Cyber Treasury, and institutional defense remittances.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'भुगतान रजिस्ट्री' : 'Payment Registry' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title={isHindi ? 'लेनदेन ताज़ा करें' : 'Refresh Transactions'}
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'भुगतान सिंक करें' : 'Sync Payments')}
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
              placeholder={isHindi ? 'भुगतान सं., मांग या UTR से खोजें...' : 'Search by Payment No, Demand, or UTR...'}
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
              <option value="">{isHindi ? 'सभी भुगतान स्थितियां' : 'All Payment Statuses'}</option>
              <option value="SUCCESS">{isHindi ? 'सफल / सत्यापित' : 'Success / Verified'}</option>
              <option value="INITIATED">{isHindi ? 'प्रारंभित' : 'Initiated'}</option>
              <option value="PENDING">{isHindi ? 'लंबित' : 'Pending'}</option>
              <option value="FAILED">{isHindi ? 'विफल' : 'Failed'}</option>
              <option value="REFUNDED">{isHindi ? 'वापस (रिफंड)' : 'Refunded'}</option>
            </select>

            {(statusFilter || searchTerm) && (
              <button
                onClick={() => {
                  setStatusFilter('');
                  setSearchTerm('');
                }}
                className="text-xs text-rose-600 hover-text-bad font-medium px-2 py-1 rounded"
              >
                {isHindi ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Table */}
      <Card
        title={isHindi ? 'भुगतान व कोषागार लेनदेन' : 'Payment & Treasury Transactions'}
        subtitle={isHindi ? `डेटाबेस से ${payments.length} लेनदेन प्रदर्शित` : `Showing ${payments.length} transactions from database`}
      >
        {isLoading ? (
          <Loader label={isHindi ? 'सर्वर से लेनदेन लोड हो रहे हैं' : 'Loading transactions from server'} />
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CreditCard className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'फ़िल्टर से कोई भुगतान लेनदेन मेल नहीं खाता' : 'No payment transactions match filter'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'अपने फ़िल्टर साफ़ करने का प्रयास करें' : 'Try clearing your filters'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={payments} />
        )}
      </Card>

    </div>
  );
}
