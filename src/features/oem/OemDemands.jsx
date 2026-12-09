import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Search, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetOemDemandsQuery } from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function OemDemands() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (debouncedSearch) p.q = debouncedSearch;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [debouncedSearch, statusFilter, page, pageSize]);

  const {
    data: demandsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemDemandsQuery(queryParams);

  const demands = demandsData?.items || [];
  const meta = demandsData?.meta || {};

  const openDemand = (r) => {
    if (r?._id) navigate(`/oem/demands/${r._id}`);
  };

  const columns = [
    {
      header: isHindi ? 'मांग संदर्भ' : 'Demand Reference',
      accessor: 'demandNo',
      render: (r) => (
        <span className="font-semibold text-brand font-mono">{r.demandNo || r._id}</span>
      ),
    },
    {
      header: isHindi ? 'अनुरोधित मॉडल' : 'Model Requested',
      accessor: 'productSnapshot',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800">
            {r.productSnapshot?.name || r.productId?.name || '—'}
          </div>
          <div className="muted small font-mono">
            SKU: {r.productSnapshot?.sku || r.productId?.sku || '—'}
          </div>
        </div>
      ),
    },
    {
      header: isHindi ? 'आवंटित शोरूम' : 'Allotted Showroom',
      accessor: 'dealerId',
      render: (r) => (
        <div>
          <span className="font-medium text-slate-700">{r.dealerId?.name || '—'}</span>
          {r.dealerId?.city && <span className="muted small block">{r.dealerId.city}</span>}
        </div>
      ),
    },
    {
      header: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot',
      accessor: 'depotId',
      render: (r) => r.depotId?.name || '—',
    },
    {
      header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Value',
      accessor: 'totalAmount',
      render: (r) => (
        <span className="font-mono font-medium text-slate-900">
          {formatCurrency(r.totalAmount || 0)}
        </span>
      ),
    },
    {
      header: isHindi ? 'पूर्ति स्थिति' : 'Fulfillment Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    // {
    //   header: 'Action',
    //   accessor: '_id',
    //   render: (r) => (
    //     <Button
    //       size="sm"
    //       variant="outline"
    //       icon={Eye}
    //       onClick={(e) => {
    //         e.stopPropagation();
    //         openDemand(r);
    //       }}
    //     >
    //       View
    //     </Button>
    //   ),
    // },
  ];

  return (
    <div className="oem-demands-page space-y-6">
      <PageHeader
        title={isHindi ? 'OEM संस्थागत मांग पाइपलाइन' : 'OEM Institutional Demand Pipeline'}
        subtitle={isHindi ? 'सप्लाई ऑर्डर जारी होने से पहले OEM दर अनुबंध के तहत रक्षा कर्मियों की स्वीकृत मांगें' : 'Defence personnel sanctioned demands under OEM rate contract prior to supply order issue'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'मांगें' : 'Demands' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {isHindi ? 'पाइपलाइन सिंक करें' : 'Sync Pipeline'}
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
                placeholder={isHindi ? 'मांग सं. से खोजें...' : 'Search by demand no...'}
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
              <option value="CREATED">{isHindi ? 'निर्मित' : 'Created'}</option>
              <option value="PAYMENT_PENDING">{isHindi ? 'भुगतान लंबित' : 'Payment Pending'}</option>
              <option value="APPROVED">{isHindi ? 'स्वीकृत' : 'Approved'}</option>
              <option value="SUPPLY_ORDER_ISSUED">{isHindi ? 'सप्लाई ऑर्डर जारी' : 'Supply Order Issued'}</option>
              <option value="PROCESSING">{isHindi ? 'प्रक्रियाधीन' : 'Processing'}</option>
              <option value="COMPLETED">{isHindi ? 'पूर्ण' : 'Completed'}</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={demands}
          loading={isLoading}
          onRowClick={openDemand}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? demands.length,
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
          emptyTitle={isHindi ? 'कोई मांग नहीं मिली' : 'No demands found'}
          emptyText={isHindi ? 'आपकी खोज से मेल खाने वाली कोई रक्षा मांग नहीं मिली।' : 'No defence demands matching your query were found.'}
        />
      </Card>
    </div>
  );
}
