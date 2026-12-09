import React from 'react';
import { Download, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetOrdersQuery } from '../../redux/api/demandApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function DepotOrders() {
  const { t, isHindi } = useTranslation();
  const { data: ordersData, isLoading: loading, isFetching, refetch } = useGetOrdersQuery();

  const orders = Array.isArray(ordersData?.items)
    ? ordersData.items
    : Array.isArray(ordersData)
    ? ordersData
    : [];

  const columns = [
    {
      header: t('beneficiary.orders.orderNo'),
      accessor: 'orderNo',
      render: (row) => <span className="font-semibold text-brand">{row.orderNo || row._id}</span>,
    },
    {
      header: isHindi ? 'आवेदक' : 'Applicant',
      accessor: 'beneficiaryId',
      render: (row) => (
        <div>
          <span className="font-semibold block">
            {row.beneficiaryId?.name || row.beneficiaryId?.fullName || row.userId?.name || (isHindi ? 'आवेदक' : 'Applicant')}
          </span>
          <span className="micro muted font-mono">
            {row.beneficiaryId?.cardId || row.beneficiaryId?.serviceNumber || ''}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'वाहन / उत्पाद' : 'Vehicle / Product',
      accessor: 'items',
      render: (row) => row.items?.[0]?.name || row.productName || 'AFD Product',
    },
    {
      header: isHindi ? 'डीलरशिप' : 'Dealership',
      accessor: 'dealerId',
      render: (row) => row.dealerId?.name || row.dealer || t('checkout.summary.authorizedDealerFallback'),
    },
    {
      header: isHindi ? 'चेसिस / VIN' : 'Chassis / VIN',
      accessor: 'delivery',
      render: (row) => (
        <span className="font-mono small">
          {row.delivery?.trackingNo || row.chassisNumber || (isHindi ? 'आवंटन प्रक्रिया में' : 'In Allocation')}
        </span>
      ),
    },
    {
      header: t('common.status'),
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: isHindi ? 'सप्लाई ऑर्डर PDF' : 'Supply Order PDF',
      accessor: '_id',
      render: (row) => (
        <button
          type="button"
          className="btn sm out"
          onClick={() => alert(`${isHindi ? 'प्रमाणित डिपो सप्लाई ऑर्डर:' : 'Certified Depot Supply Order:'} ${row.orderNo || row._id}`)}
        >
          <Download size={13} />
          <span>{t('common.download')}</span>
        </button>
      ),
    },
  ];

  return (
    <div className="depot-orders-page">
      <PageHeader
        title={t('portals.depot.ordersTitle')}
        subtitle={isHindi ? 'वाहन प्रेषण, शोरूम डिलीवरी स्थिति और चेसिस आवंटन अभिलेखों की निगरानी करें' : 'Monitor vehicle dispatches, showroom delivery status, and chassis allocation records'}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {t('common.refresh')}
          </Button>
        }
      />

      <Card>
        <DataTable columns={columns} data={orders} loading={loading} />
      </Card>
    </div>
  );
}
