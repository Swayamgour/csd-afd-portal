import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, RefreshCw, AlertCircle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetOrdersQuery } from '../../redux/api/demandApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { useTranslation } from '../../i18n/index.js';

export function BeneficiaryOrders() {
  const { t, locale, isHindi } = useTranslation();
  const { data: ordersData, isLoading: loading, isError, error, refetch } = useGetOrdersQuery();

  const orders = ordersData?.items || [];

  const columns = [
    {
      header: t('beneficiary.orders.orderNo'),
      accessor: 'orderNo',
      render: (row) => (
        <span className="font-semibold text-brand font-mono">
          {row.orderNo || row._id?.slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      header: t('beneficiary.orders.demandNo'),
      accessor: 'demandId',
      render: (row) => (
        <span className="font-mono text-slate-700">
          {row.demandId?.demandNo || row.demandId || (isHindi ? 'प्रत्यक्ष' : 'Direct')}
        </span>
      ),
    },
    {
      header: t('beneficiary.orders.amount'),
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold text-slate-900">
          ₹ {(row.amount || 0).toLocaleString(locale)}
        </span>
      ),
    },
    {
      header: isHindi ? 'चेसिस / VIN' : 'Chassis / VIN',
      accessor: 'chassisNumber',
      render: (row) => (
        <span className="font-mono small">{row.chassisNumber || (isHindi ? 'आवंटन प्रक्रिया में' : 'In Allocation')}</span>
      ),
    },
    {
      header: isHindi ? 'ऑर्डर तिथि' : 'Order Date',
      accessor: 'createdAt',
      render: (row) => new Date(row.createdAt).toLocaleDateString(locale),
    },
    {
      header: t('beneficiary.orders.status'),
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: t('beneficiary.demands.actions'),
      accessor: '_id',
      render: (row) => (
        <Link to={`/beneficiary/orders/${row._id || row.id}`} className="btn sm out">
          <Eye size={14} />
          <span>{isHindi ? 'ऑर्डर ट्रैक करें' : 'Track Order'}</span>
        </Link>
      ),
    },
  ];

  return (
    <div className="beneficiary-orders-page">
      <PageHeader
        title={t('beneficiary.orders.title')}
        subtitle={isHindi ? 'अधिकृत डीलरशिप को जारी प्रमाणित सीएसडी सप्लाई ऑर्डर देखें और वाहन आवंटन ट्रैक करें' : 'View certified CSD Supply Orders issued to authorized dealerships and track vehicle allocation'}
      />

      {isError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600" />
            <span>{getErrorMessage(error, isHindi ? 'सप्लाई ऑर्डर लाने में विफल।' : 'Failed to fetch supply orders.')}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      <Card>
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          emptyTitle={t('beneficiary.orders.emptyTitle')}
          emptyText={t('beneficiary.orders.emptyText')}
        />
      </Card>
    </div>
  );
}

export default BeneficiaryOrders;
