import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Eye, Search, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetOrdersQuery } from '../../redux/api/demandApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdOrders() {
  const { isHindi } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch) p.q = debouncedSearch;
    return p;
  }, [statusFilter, debouncedSearch]);

  const { data: ordersData, isLoading, isFetching, refetch } = useGetOrdersQuery(queryParams);

  const orders = useMemo(() => {
    return ordersData?.items || (Array.isArray(ordersData) ? ordersData : []);
  }, [ordersData]);

  const pagedOrders = useMemo(() => {
    const start = (page - 1) * pageSize;
    return orders.slice(start, start + pageSize);
  }, [orders, page, pageSize]);

  const kpiStats = useMemo(() => {
    const total = orders.length;
    const placed = orders.filter((o) => o.status === 'PLACED').length;
    const delivered = orders.filter((o) => o.status === 'DELIVERED' || o.status === 'COMPLETED').length;
    const transit = orders.filter((o) => o.status === 'IN_TRANSIT' || o.status === 'READY_FOR_DELIVERY').length;

    return [
      { title: isHindi ? 'कुल सप्लाई ऑर्डर' : 'Total Supply Orders', value: total, subtitle: isHindi ? 'राष्ट्रीय जारी मात्रा' : 'National Issued Volume' },
      { title: isHindi ? 'सौंपे गए / डिलीवर' : 'Handed Over / Delivered', value: delivered, subtitle: isHindi ? `${total > 0 ? Math.round((delivered / total) * 100) : 0}% पूर्ति दर` : `${total > 0 ? Math.round((delivered / total) * 100) : 0}% Fulfillment Rate` },
      { title: isHindi ? 'मार्ग में सक्रिय' : 'Active In-Transit', value: transit, subtitle: isHindi ? 'लॉजिस्टिक्स पाइपलाइन' : 'Logistics Pipeline' },
      { title: isHindi ? 'डीलर कार्रवाई प्रतीक्षित' : 'Awaiting Dealer Action', value: placed, subtitle: isHindi ? 'स्टॉकयार्ड आवंटन' : 'Stockyard Allocation' },
    ];
  }, [orders, isHindi]);

  const columns = [
    {
      header: isHindi ? 'सप्लाई ऑर्डर सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (row) => <span className="font-mono font-bold text-brand">{row.orderNo || row.id}</span>,
    },
    {
      header: isHindi ? 'मांग संदर्भ' : 'Demand Reference',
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
            {row.beneficiaryId?.name || row.beneficiaryId?.fullName || row.userId?.name || row.beneficiaryName || (isHindi ? 'आवेदक' : 'Applicant')}
          </span>
          <span className="text-tiny text-muted font-mono">
            {row.beneficiaryId?.cardId || row.beneficiaryId?.serviceNumber || row.serviceNumber || ''}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'AFD आइटम व इंडेक्स' : 'AFD Item & Index',
      accessor: 'items',
      render: (row) => (
        <div>
          <span className="font-medium text-xs block text-ink">
            {row.items?.[0]?.name || row.productName || (isHindi ? 'AFD आइटम' : 'AFD Item')}
          </span>
          <span className="text-tiny text-muted font-mono">
            SKU: {row.items?.[0]?.sku || row.sku || 'AFD-SKU'}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'वाणिज्यिक डीलरशिप' : 'Commercial Dealership',
      accessor: 'dealerId',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800">
          {row.dealerId?.name || row.dealer || (isHindi ? 'अधिकृत डीलरशिप' : 'Authorized Dealership')}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Value',
      accessor: 'amount',
      render: (row) => (
        <span className="font-bold font-mono text-xs text-ink">
          {formatCurrency(row.amount || row.totalAmount || row.csdPrice, 2)}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => (
        <Badge
          variant={
            row.status === 'DELIVERED' || row.status === 'COMPLETED'
              ? 'success'
              : row.status === 'IN_TRANSIT'
                ? 'brand'
                : 'warning'
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`/csd/orders/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'ऑर्डर डोज़ियर देखें' : 'Inspect Order Dossier'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="csd-orders-page space-y-6">
      <PageHeader
        title={isHindi ? 'राष्ट्रीय सप्लाई ऑर्डर निर्देशिका' : 'National Supply Orders Directory'}
        subtitle={isHindi ? 'OEM, क्षेत्रीय डिपो और वाणिज्यिक डीलरशिप को जारी डिजिटल सप्लाई ऑर्डर की निगरानी।' : 'Oversight of digital supply orders issued to OEMs, regional depots, and commercial dealerships.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'सप्लाई ऑर्डर' : 'Supply Orders' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title={isHindi ? 'ऑर्डर ताज़ा करें' : 'Refresh Orders'}
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'ऑर्डर सिंक करें' : 'Sync Orders')}
          </Button>
        }
      />

      {/* Live KPI Cards */}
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
              placeholder={isHindi ? 'SO संख्या, चेसिस या डीलर से खोजें...' : 'Search by SO number, Chassis, or Dealer...'}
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
              <option value="">{isHindi ? 'सभी ऑर्डर स्थितियां' : 'All Order Statuses'}</option>
              <option value="PLACED">{isHindi ? 'दर्ज / जारी' : 'Placed / Issued'}</option>
              <option value="IN_TRANSIT">{isHindi ? 'मार्ग में' : 'In Transit'}</option>
              <option value="READY_FOR_DELIVERY">{isHindi ? 'डिलीवरी के लिए तैयार' : 'Ready For Delivery'}</option>
              <option value="DELIVERED">{isHindi ? 'डिलीवर किया गया' : 'Delivered'}</option>
              <option value="COMPLETED">{isHindi ? 'पूर्ण' : 'Completed'}</option>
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

      {/* Orders Table */}
      <Card title={isHindi ? 'आधिकारिक सप्लाई ऑर्डर' : 'Official Supply Orders'} subtitle={isHindi ? `डेटाबेस में पंजीकृत ${orders.length} ऑर्डर प्रदर्शित` : `Showing ${orders.length} orders registered in database`}>
        {isLoading ? (
          <Loader label={isHindi ? 'सर्वर से सप्लाई ऑर्डर लोड हो रहे हैं' : 'Loading supply orders from server'} />
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Truck className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'मानदंड से कोई सप्लाई ऑर्डर मेल नहीं खाता' : 'No supply orders match criteria'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'कृपया अपने फ़िल्टर बदलकर देखें' : 'Try adjusting your filters'}</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={pagedOrders}
            pagination={{
              page,
              pageSize,
              totalItems: orders.length,
              totalPages: Math.ceil(orders.length / pageSize) || 1,
              onPageChange: (newPage) => {
                setPage(newPage);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              },
              onPageSizeChange: (newLimit) => {
                setPageSize(newLimit);
                setPage(1);
              },
            }}
          />
        )}
      </Card>

    </div>
  );
}
