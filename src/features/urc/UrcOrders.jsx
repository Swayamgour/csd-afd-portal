import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetOrdersQuery } from '../../redux/api/demandApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function UrcOrders() {
  const { t, isHindi } = useTranslation();
  const { data: ordersData, isLoading: loading, isFetching, refetch } = useGetOrdersQuery();

  const orders = Array.isArray(ordersData?.items)
    ? ordersData.items
    : Array.isArray(ordersData)
    ? ordersData
    : [];

  const columns = [
    {
      header: isHindi ? 'ऑर्डर संदर्भ' : 'Order Ref',
      accessor: 'orderNo',
      render: (r) => <span className="font-semibold text-brand">{r.orderNo || r._id}</span>,
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (r) => (
        <div>
          <span className="font-semibold block">
            {r.beneficiaryId?.name || r.beneficiaryId?.fullName || r.userId?.name || (isHindi ? 'आवेदक' : 'Applicant')}
          </span>
          {r.beneficiaryId?.cardId && (
            <span className="micro muted font-mono">{r.beneficiaryId.cardId}</span>
          )}
        </div>
      ),
    },
    {
      header: isHindi ? 'वाहन / उत्पाद' : 'Item / Vehicle',
      accessor: 'items',
      render: (r) => r.items?.[0]?.name || r.productName || 'AFD Product',
    },
    {
      header: isHindi ? 'डीलर शोरूम' : 'Dealer Showroom',
      accessor: 'dealerId',
      render: (r) => r.dealerId?.name || r.dealer || t('checkout.summary.authorizedDealerFallback'),
    },
    {
      header: t('common.status'),
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="urc-orders-page">
      <PageHeader
        title={t('portals.urc.ordersTitle')}
        subtitle={isHindi ? 'इस यूनिट कैंटीन के अंतर्गत कर्मियों के लिए डिलीवरी निष्पादन ट्रैक करें' : 'Track delivery execution for personnel under this unit canteen'}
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
