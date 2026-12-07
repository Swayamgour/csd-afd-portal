import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, RefreshCw, Search, Phone, Mail } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetOemDealersQuery } from '../../redux/api/oemApi.js';
import Loader from '../../components/common/Loader.jsx';

export default function OemDealers() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [stateFilter, setStateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const navigate = useNavigate();

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (debouncedSearch) p.q = debouncedSearch;
    if (stateFilter) p.state = stateFilter;
    return p;
  }, [debouncedSearch, stateFilter, page, pageSize]);

  const {
    data: dealersData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemDealersQuery(queryParams);

  const dealers = dealersData?.items || [];
  const meta = dealersData?.meta || {};

  const columns = [
    {
      header: 'Dealership Name',
      accessor: 'name',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.name}</div>
          <div className="muted small font-mono">{r.code}</div>
        </div>
      ),
    },
    {
      header: 'Location / State',
      accessor: 'city',
      render: (r) => (
        <div>
          <span className="font-medium text-slate-700">{r.city || '—'}</span>
          {r.state && <span className="muted small block">{r.state}</span>}
        </div>
      ),
    },
    {
      header: 'Contact Details',
      accessor: 'contact',
      render: (r) => (
        <div className="small">
          {r.phone && (
            <div className="flex items-center gap-1 muted">
              <Phone size={12} /> {r.phone}
            </div>
          )}
          {r.email && (
            <div className="flex items-center gap-1 muted">
              <Mail size={12} /> {r.email}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'CSD Status',
      accessor: 'active',
      render: (r) => (
        <Badge variant={r.active ? 'success' : 'neutral'}>
          {r.active ? 'Active Dealer' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          icon={Store}
          onClick={() => navigate(`/oem/dealers/${r._id}`)}
        >
          View Showroom
        </Button>
      ),
    },
  ];

  return (
    <div className="oem-dealers-page space-y-6">
      <PageHeader
        title="Authorized Dealership Network"
        subtitle="Manage OEM authorized dealer showrooms, depot appointments, and product allotments"
        breadcrumbs={[
          { label: 'OEM Portal', href: '/oem/dashboard' },
          { label: 'Dealerships' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            Sync Network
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
                placeholder="Search by dealership name, code, or city..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="w-44">
              <input
                type="text"
                className="form-control"
                placeholder="Filter by state..."
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={dealers}
          loading={isLoading}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? dealers.length,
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
          emptyTitle="No dealerships found"
          emptyText="No dealerships matching your query exist in your authorized OEM network."
        />
      </Card>
    </div>
  );
}
