import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useGetOrdersReportQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function DealerReports() {
  const { isHindi, locale } = useTranslation();
  const { data: ordersData, isLoading: loading, isFetching, refetch } = useGetOrdersReportQuery();

  const orders = Array.isArray(ordersData)
    ? ordersData
    : Array.isArray(ordersData?.items)
    ? ordersData.items
    : [];

  const columns = [
    {
      header: isHindi ? 'आपूर्ति आदेश सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => <span className="font-semibold text-brand">{r.orderNo || r._id}</span>,
    },
    {
      header: isHindi ? 'वाहन मॉडल' : 'Vehicle Model',
      accessor: 'items',
      render: (r) => r.items?.[0]?.name || r.productName || (isHindi ? 'एएफडी उत्पाद' : 'AFD Product'),
    },
    {
      header: isHindi ? 'आवंटित डिपो' : 'Assigned Depot',
      accessor: 'depotId',
      render: (r) => r.depotId?.name || (isHindi ? 'डिपो' : 'Depot'),
    },
    {
      header: isHindi ? 'चेसिस / ट्रैकिंग' : 'Chassis / Tracking',
      accessor: 'delivery',
      render: (r) => r.delivery?.trackingNo || (isHindi ? 'आवंटन लंबित' : 'Pending Allocation'),
    },
    {
      header: isHindi ? 'आदेश मूल्य' : 'Order Value',
      accessor: 'amount',
      render: (r) => `₹ ${(r.amount || 0).toLocaleString(locale)}`,
    },
    { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="dealer-reports-page">
      <PageHeader
        title={isHindi ? 'डीलरशिप डिलीवरी प्रदर्शन रिपोर्ट' : 'Dealership Delivery Performance Reports'}
        subtitle={isHindi ? 'इस डीलरशिप को आवंटित आदेशों और डिलीवरी पूर्ति ट्रैकिंग का लाइव ऑडिट' : 'Live audit of orders assigned to this dealership and delivery fulfillment tracking'}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {isHindi ? 'रीफ्रेश' : 'Refresh'}
          </Button>
        }
      />
      <Card>
        <DataTable columns={columns} data={orders} loading={loading} />
      </Card>
    </div>
  );
}
