import React from 'react';
import { Download, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useGetPaymentsQuery } from '../../redux/api/paymentApi.js';
import { paymentMethodLabel } from '../../utils/demandStatus.js';

export default function DepotTransactions() {
  const { data: paymentsData, isLoading: loading, isFetching, refetch } = useGetPaymentsQuery();

  const payments = Array.isArray(paymentsData?.items)
    ? paymentsData.items
    : Array.isArray(paymentsData)
    ? paymentsData
    : [];

  const columns = [
    {
      header: 'Payment No.',
      accessor: 'paymentNo',
      render: (r) => <span className="font-semibold text-brand font-mono">{r.paymentNo || r._id}</span>,
    },
    {
      header: 'Demand / Beneficiary',
      accessor: 'demandId',
      render: (r) => (
        <div>
          <span className="font-mono font-semibold block">
            {typeof r.demandId === 'object' ? r.demandId?.demandNo || r.demandId?._id : r.demandId}
          </span>
          {(r.beneficiaryId?.name || r.beneficiaryId?.cardId) && (
            <span className="micro muted">
              {[r.beneficiaryId?.name, r.beneficiaryId?.cardId].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (r) => (
        <span className="font-bold">
          ₹ {Number(r.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      header: 'Channel / Method',
      accessor: 'method',
      render: (r) => (r.method ? paymentMethodLabel(r.method) : r.provider || 'Online Gateway'),
    },
    {
      header: 'UTR / Gateway Ref',
      accessor: 'gatewayTxnId',
      render: (r) => (
        <div>
          <span className="font-mono small block">
            {r.transferDetails?.self?.utrNumber || r.gatewayTxnId || r.gatewayPaymentId || r.transactionRef || '—'}
          </span>
          {r.transferDetails?.self?.bankName && (
            <span className="micro muted">{r.transferDetails.self.bankName}</span>
          )}
        </div>
      ),
    },
    { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    {
      header: 'Receipt',
      accessor: 'transferDetails',
      render: (r) =>
        r.transferDetails?.receiptUrl ? (
          <a className="btn sm out" href={r.transferDetails.receiptUrl} target="_blank" rel="noreferrer">
            <Download size={13} />
            <span>Receipt</span>
          </a>
        ) : (
          <span className="muted small">—</span>
        ),
    },
  ];

  return (
    <div className="depot-transactions-page">
      <PageHeader
        title="Regional Depot Treasury Transactions"
        subtitle="Receipts reconciled through SBI Cyber Treasury for regional demands"
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Refresh
          </Button>
        }
      />

      <Card>
        <DataTable columns={columns} data={payments} loading={loading} />
      </Card>
    </div>
  );
}
