import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, FileText, Eye, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdDemands() {
  const { isHindi } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const detailBase = pathname.startsWith('/admin') ? '/admin/demands' : '/csd/demands';
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (debouncedSearch) p.q = debouncedSearch;
    return p;
  }, [statusFilter, debouncedSearch]);

  const { data: demandsData, isLoading, isFetching, refetch } = useGetDemandsQuery(queryParams);

  const demands = useMemo(() => {
    return demandsData?.items || (Array.isArray(demandsData) ? demandsData : []);
  }, [demandsData]);

  const pagedDemands = useMemo(() => {
    const start = (page - 1) * pageSize;
    return demands.slice(start, start + pageSize);
  }, [demands, page, pageSize]);

  const kpiStats = useMemo(() => {
    const total = demands.length;
    const processing = demands.filter((d) => ['DEALER_VERIFICATION', 'DEPOT_PROCESSING', 'PROCESSING'].includes(d.status)).length;
    const approved = demands.filter((d) => ['APPROVED', 'SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(d.status)).length;
    const pendingPayment = demands.filter((d) => d.paymentStatus === 'UNPAID' || d.status === 'PAYMENT_PENDING').length;

    return [
      { title: isHindi ? 'कुल AFD मांगें' : 'Total AFD Demands', value: total, subtitle: isHindi ? 'राष्ट्रीय मांग मात्रा' : 'National Indent Volume' },
      { title: isHindi ? 'प्रोसेसिंग व सत्यापन' : 'Processing & Verification', value: processing, subtitle: isHindi ? 'सत्यापन कतार' : 'Verification Queue' },
      { title: isHindi ? 'स्वीकृत व सप्लाई जारी' : 'Approved & Supply Issued', value: approved, subtitle: isHindi ? `${total > 0 ? Math.round((approved / total) * 100) : 0}% स्वीकृत` : `${total > 0 ? Math.round((approved / total) * 100) : 0}% Sanctioned` },
      { title: isHindi ? 'भुगतान लंबित / अवैतनिक' : 'Pending Payment / Unpaid', value: pendingPayment, subtitle: isHindi ? 'निपटान प्रतीक्षित' : 'Awaiting Settlement' },
    ];
  }, [demands, isHindi]);

  const columns = [
    {
      header: isHindi ? 'मांग संख्या' : 'Demand No',
      accessor: 'demandNo',
      render: (d) => <span className="font-mono font-bold text-brand">{d.demandNo}</span>,
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (d) => (
        <div>
          <div className="font-semibold text-xs text-ink">
            {d.beneficiaryId?.name || d.beneficiaryId?.fullName || d.userId?.name || (isHindi ? 'आवेदक' : 'Applicant')}
          </div>
          <div className="text-tiny text-muted font-mono">
            {d.beneficiaryId?.cardId || d.beneficiaryId?.serviceNumber || ''}
            {(d.beneficiaryId?.entitlement || d.beneficiaryId?.rank || d.payLevel)
              ? ` (${d.beneficiaryId?.entitlement || d.beneficiaryId?.rank || (isHindi ? `वेतन स्तर ${d.payLevel}` : `Pay Level ${d.payLevel}`)})`
              : ''}
          </div>
        </div>
      ),
    },
    {
      header: isHindi ? 'मांगित उत्पाद' : 'Product Indented',
      accessor: 'productSnapshot',
      render: (d) => (
        <div>
          <div className="font-medium text-xs text-ink">{d.productSnapshot?.name || d.productId?.name || (isHindi ? 'AFD आइटम' : 'AFD Item')}</div>
          <div className="text-tiny text-muted font-mono">
            SKU: {d.productSnapshot?.sku || d.productSnapshot?.indexNo || d.productId?.sku || 'N/A'}
            {d.selectedColor ? ` · ${d.selectedColor}` : ''}
          </div>
        </div>
      ),
    },
    {
      header: isHindi ? 'वाणिज्यिक (OEM व डीलर)' : 'Commercial (OEM & Dealer)',
      accessor: 'dealerId',
      render: (d) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-800">{d.dealerId?.name || (isHindi ? 'अधिकृत डीलरशिप' : 'Authorized Dealership')}</div>
          <div className="text-tiny text-muted">
            {[d.dealerId?.city, d.dealerId?.code ? `${isHindi ? 'कोड:' : 'Code:'} ${d.dealerId.code}` : ''].filter(Boolean).join(' · ')}
          </div>
        </div>
      ),
    },
    {
      header: isHindi ? 'डिपो व URC केंद्र' : 'Depot & URC Node',
      accessor: 'depotId',
      render: (d) => (
        <div className="text-xs">
          <div><strong className="text-slate-600">{isHindi ? 'डिपो:' : 'Depot:'}</strong> {d.depotId?.name || (isHindi ? 'बेस डिपो' : 'Base Depot')}</div>
          <div className="text-muted"><strong className="text-slate-600">URC:</strong> {d.urcId?.name || (isHindi ? 'आवंटित URC' : 'Assigned URC')}</div>
          {d.supplyOrderNo && <div className="text-tiny font-mono text-brand">SO: {d.supplyOrderNo}</div>}
        </div>
      ),
    },
    {
      header: isHindi ? 'स्वीकृत राशि' : 'Sanction Amount',
      accessor: 'totalAmount',
      render: (d) => <span className="font-bold font-mono text-ink text-xs">{formatCurrency(d.totalAmount, 2)}</span>,
    },
    {
      header: isHindi ? 'भुगतान' : 'Payment',
      accessor: 'paymentStatus',
      render: (d) => (
        <Badge variant={d.paymentStatus === 'PAID' ? 'success' : d.paymentStatus === 'UNPAID' ? 'warning' : 'neutral'}>
          {d.paymentStatus}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (d) => (
        <Badge
          variant={
            d.status === 'COMPLETED'
              ? 'success'
              : d.status === 'APPROVED' || d.status === 'SUPPLY_ORDER_ISSUED'
              ? 'brand'
              : d.status === 'REJECTED'
              ? 'danger'
              : 'warning'
          }
        >
          {d.status}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: '_id',
      render: (d) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`${detailBase}/${d._id || d.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'मांग देखें' : 'Inspect Demand'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="csd-demands-page space-y-6">
      <PageHeader
        title={isHindi ? 'राष्ट्रीय AFD मांग निगरानी निदेशालय' : 'National AFD Demand Monitoring Directorate'}
        subtitle={isHindi ? 'सभी क्षेत्रीय डिपो, URC कैंटीन और OEM डीलरशिप नेटवर्क में रक्षा मांगों की निगरानी।' : 'Oversight of defense indents across all regional Depots, URC canteens, and OEM dealership networks.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'मांग निगरानी' : 'Demand Monitoring' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title={isHindi ? 'मांगें ताज़ा करें' : 'Refresh Demands'}
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'मांगें सिंक करें' : 'Sync Demands')}
          </Button>
        }
      />

      {/* KPI Cards */}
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

      {/* Search and Filters */}
      <Card>
        <div className="flex flex-col bar-row items-center justify-between gap-4 p-2">
          <div className="relative w-full bar-search">
            <Search className="absolute left-3 icon-center-y h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={isHindi ? 'मांग सं., सेवा सं. या मॉडल से खोजें...' : 'Search by Demand No, Service No, or Model...'}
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
              <option value="">{isHindi ? 'सभी मांग स्थितियां' : 'All Demand Statuses'}</option>
              <option value="CREATED">{isHindi ? 'निर्मित' : 'Created'}</option>
              <option value="PAYMENT_PENDING">{isHindi ? 'भुगतान लंबित' : 'Payment Pending'}</option>
              <option value="PAID">{isHindi ? 'भुगतान पूर्ण' : 'Paid'}</option>
              <option value="DEALER_VERIFICATION">{isHindi ? 'डीलर सत्यापन' : 'Dealer Verification'}</option>
              <option value="DEPOT_PROCESSING">{isHindi ? 'डिपो प्रोसेसिंग' : 'Depot Processing'}</option>
              <option value="APPROVED">{isHindi ? 'स्वीकृत' : 'Approved'}</option>
              <option value="SUPPLY_ORDER_ISSUED">{isHindi ? 'सप्लाई ऑर्डर जारी' : 'Supply Order Issued'}</option>
              <option value="PROCESSING">{isHindi ? 'प्रक्रियाधीन' : 'Processing'}</option>
              <option value="COMPLETED">{isHindi ? 'पूर्ण' : 'Completed'}</option>
              <option value="REJECTED">{isHindi ? 'अस्वीकृत' : 'Rejected'}</option>
              <option value="CANCELLED">{isHindi ? 'निरस्त' : 'Cancelled'}</option>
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

      {/* Demand Table */}
      <Card title={isHindi ? 'AFD मांग आवेदन' : 'AFD Demand Indents'} subtitle={isHindi ? `${demands.length} पंजीकृत मांगें प्रदर्शित` : `Displaying ${demands.length} registered demands`}>
        {isLoading ? (
          <Loader label={isHindi ? 'सर्वर से मांगें लोड हो रही हैं' : 'Retrieving demands from server'} />
        ) : demands.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'फ़िल्टर से कोई मांग मेल नहीं खाती' : 'No demands match filter'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'कृपया अपने फ़िल्टर बदलकर देखें' : 'Try adjusting your filters'}</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={pagedDemands}
            pagination={{
              page,
              pageSize,
              totalItems: demands.length,
              totalPages: Math.ceil(demands.length / pageSize) || 1,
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
