import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Search, Edit3, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetOemOrdersQuery } from '../../redux/api/oemApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function OemOrders() {
  const { isHindi } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const navigate = useNavigate();

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (debouncedSearch) p.q = debouncedSearch;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [debouncedSearch, statusFilter, page, pageSize]);

  const {
    data: ordersData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemOrdersQuery(queryParams);

  const orders = ordersData?.items || [];
  const meta = ordersData?.meta || {};

  const columns = [
    {
      header: isHindi ? 'सप्लाई ऑर्डर सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => (
        <span className="font-semibold text-brand font-mono">{r.orderNo || r._id}</span>
      ),
    },
    {
      header: isHindi ? 'डीलरशिप शोरूम' : 'Dealership Showroom',
      accessor: 'dealerId',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800">{r.dealerId?.name || '—'}</div>
          <div className="muted small">{r.dealerId?.city ? `${r.dealerId.city}, ${r.dealerId.state || ''}` : ''}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'आवंटित VIN / चेसिस' : 'Allocated VIN / Chassis',
      accessor: 'delivery',
      render: (r) => (
        <div>
          <div className="font-mono small font-semibold">
            {r.delivery?.chassisNo || r.delivery?.trackingNo || (
              <span className="text-warning">{isHindi ? 'आवंटन लंबित' : 'Allocation Pending'}</span>
            )}
          </div>
          {r.delivery?.engineNo && (
            <div className="muted small font-mono">{isHindi ? 'इंजन:' : 'Eng:'} {r.delivery.engineNo}</div>
          )}
        </div>
      ),
    },
    {
      header: isHindi ? 'ऑर्डर मूल्य' : 'Order Value',
      accessor: 'amount',
      render: (r) => (
        <span className="font-mono font-medium text-slate-900">
          {formatCurrency(r.amount || 0)}
        </span>
      ),
    },
    {
      header: isHindi ? 'पूर्ति स्थिति' : 'Fulfillment Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" icon={Eye} onClick={() => navigate(`/oem/orders/${r._id}`)}>
            {isHindi ? 'देखें' : 'View'}
          </Button>
          {r.status !== 'DELIVERED' && r.status !== 'CANCELLED' && (
            <Button size="sm" variant="primary" icon={Edit3} onClick={() => navigate(`/oem/orders/${r._id}`)}>
              {isHindi ? 'अपडेट करें' : 'Update'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="oem-orders-page space-y-6">
      <PageHeader
        title={isHindi ? 'OEM सप्लाई ऑर्डर एवं फ़ैक्टरी डिस्पैच पाइपलाइन' : 'OEM Supply Orders & Factory Dispatch Pipeline'}
        subtitle={isHindi ? 'फ़ैक्टरी चेसिस आवंटन, वाणिज्यिक चालान और डीलरशिप डिस्पैच लॉजिस्टिक्स प्रबंधित करें' : 'Manage factory chassis allocation, commercial invoices, and dealership dispatch logistics'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'सप्लाई ऑर्डर' : 'Supply Orders' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {isHindi ? 'ऑर्डर सिंक करें' : 'Sync Orders'}
          </Button>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-2 justify-between items-center mb-3">
          <div className="flex gap-2 items-center flex-1 max-w-md">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-3 text-muted pointer-events-none" />
              <input
                type="text"
                className="form-control pl-9"
                placeholder={isHindi ? 'ऑर्डर सं. से खोजें...' : 'Search by order no...'}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="form-control w-44"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
              <option value="PLACED">{isHindi ? 'दर्ज (VIN आवश्यक)' : 'Placed (Needs VIN)'}</option>
              <option value="PROCESSING">{isHindi ? 'प्रक्रियाधीन (VIN अंकित)' : 'Processing (VIN Stamped)'}</option>
              <option value="DISPATCHED">{isHindi ? 'प्रेषित (मार्ग में)' : 'Dispatched (In Transit)'}</option>
              <option value="DELIVERED">{isHindi ? 'डिलीवर किया गया' : 'Delivered'}</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={orders}
          loading={isLoading}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? orders.length,
            pageSize,
            onPageChange: (newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            onPageSizeChange: (newLimit) => {
              setPageSize(newLimit);
              setPage(1);
            },
          }}
          emptyTitle={isHindi ? 'कोई सप्लाई ऑर्डर नहीं मिला' : 'No supply orders found'}
          emptyText={isHindi ? 'आपके फ़िल्टर मानदंड से मेल खाने वाला कोई संस्थागत ऑर्डर नहीं मिला।' : 'No institutional orders matching your filter criteria were found.'}
        />
      </Card>

    </div>
  );
}
