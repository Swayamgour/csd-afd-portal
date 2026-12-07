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

export default function OemOrders() {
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
      header: 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => (
        <span className="font-semibold text-brand font-mono">{r.orderNo || r._id}</span>
      ),
    },
    {
      header: 'Dealership Showroom',
      accessor: 'dealerId',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800">{r.dealerId?.name || '—'}</div>
          <div className="muted small">{r.dealerId?.city ? `${r.dealerId.city}, ${r.dealerId.state || ''}` : ''}</div>
        </div>
      ),
    },
    {
      header: 'Allocated VIN / Chassis',
      accessor: 'delivery',
      render: (r) => (
        <div>
          <div className="font-mono small font-semibold">
            {r.delivery?.chassisNo || r.delivery?.trackingNo || (
              <span className="text-warning">Allocation Pending</span>
            )}
          </div>
          {r.delivery?.engineNo && (
            <div className="muted small font-mono">Eng: {r.delivery.engineNo}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Order Value',
      accessor: 'amount',
      render: (r) => (
        <span className="font-mono font-medium text-slate-900">
          {formatCurrency(r.amount || 0)}
        </span>
      ),
    },
    {
      header: 'Fulfillment Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" icon={Eye} onClick={() => navigate(`/oem/orders/${r._id}`)}>
            View
          </Button>
          {r.status !== 'DELIVERED' && r.status !== 'CANCELLED' && (
            <Button size="sm" variant="primary" icon={Edit3} onClick={() => navigate(`/oem/orders/${r._id}`)}>
              Update
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="oem-orders-page space-y-6">
      <PageHeader
        title="OEM Supply Orders & Factory Dispatch Pipeline"
        subtitle="Manage factory chassis allocation, commercial invoices, and dealership dispatch logistics"
        breadcrumbs={[
          { label: 'OEM Portal', href: '/oem/dashboard' },
          { label: 'Supply Orders' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Sync Orders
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
                placeholder="Search by order no..."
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
              <option value="">All Statuses</option>
              <option value="PLACED">Placed (Needs VIN)</option>
              <option value="PROCESSING">Processing (VIN Stamped)</option>
              <option value="DISPATCHED">Dispatched (In Transit)</option>
              <option value="DELIVERED">Delivered</option>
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
          emptyTitle="No supply orders found"
          emptyText="No institutional orders matching your filter criteria were found."
        />
      </Card>

    </div>
  );
}
