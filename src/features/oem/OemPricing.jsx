import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PlusCircle, RefreshCw, CheckCircle2, X, Edit3 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';

import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useGetOemPricingQuery, useGetOemProductsQuery } from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

const INDIAN_STATES = [
  'ANDAMAN AND NICOBAR ISLANDS', 'ANDHRA PRADESH', 'ARUNACHAL PRADESH', 'ASSAM',
  'BIHAR', 'CHANDIGARH', 'CHHATTISGARH', 'DADRA AND NAGAR HAVELI', 'DAMAN AND DIU',
  'DELHI', 'GOA', 'GUJARAT', 'HARYANA', 'HIMACHAL PRADESH', 'JAMMU AND KASHMIR',
  'JHARKHAND', 'KARNATAKA', 'KERALA', 'LADAKH', 'LAKSHADWEEP', 'MADHYA PRADESH',
  'MAHARASHTRA', 'MANIPUR', 'MEGHALAYA', 'MIZORAM', 'NAGALAND', 'ODISHA',
  'PUDUCHERRY', 'PUNJAB', 'RAJASTHAN', 'SIKKIM', 'TAMIL NADU', 'TELANGANA',
  'TRIPURA', 'UTTAR PRADESH', 'UTTARAKHAND', 'WEST BENGAL'
];

export default function OemPricing() {
  const { isHindi, locale } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [stateFilter, setStateFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (location.state?.toast) {
      setToastMessage(location.state.toast);
      window.history.replaceState({}, document.title);
      const timer = setTimeout(() => setToastMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [location]);

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (stateFilter) p.state = stateFilter;
    if (productFilter) p.productId = productFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [stateFilter, productFilter, statusFilter, page, pageSize]);

  const {
    data: pricingData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemPricingQuery(queryParams);

  const { data: productsData } = useGetOemProductsQuery({ limit: 50, status: 'ACTIVE' });

  const prices = pricingData?.items || [];
  const meta = pricingData?.meta || {};
  const products = productsData?.items || [];

  const handleOpenCreate = () => {
    navigate('/oem/pricing/new');
  };

  const handleOpenEdit = (priceDoc) => {
    navigate(`/oem/pricing/${priceDoc._id || priceDoc.id}/edit`);
  };

  const columns = [
    {
      header: isHindi ? 'वाहन मॉडल' : 'Vehicle Model',
      accessor: 'productId',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.productId?.name || (isHindi ? 'सूचीबद्ध मॉडल' : 'Empaneled Model')}</div>
          <div className="muted small font-mono">SKU: {r.productId?.sku}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'राज्य / क्षेत्र' : 'State / Territory',
      accessor: 'state',
      render: (r) => (
        <span className="font-semibold text-brand text-xs uppercase">{r.state}</span>
      ),
    },
    {
      header: isHindi ? 'मूल दर (एक्स-फ़ैक्टरी)' : 'Base Rate (Ex-Factory)',
      accessor: 'basePrice',
      render: (r) => (
        <span className="font-mono text-slate-700">{formatCurrency(r.basePrice || 0)}</span>
      ),
    },
    {
      header: isHindi ? 'अंतिम सीएसडी मूल्य' : 'Final CSD Price',
      accessor: 'salePrice',
      render: (r) => (
        <span className="font-mono font-bold text-slate-900">{formatCurrency(r.salePrice || 0)}</span>
      ),
    },
    {
      header: isHindi ? 'कर दर' : 'Tax Rate',
      accessor: 'taxPercent',
      render: (r) => <span className="small">{r.taxPercent}% GST</span>,
    },
    {
      header: isHindi ? 'प्रभावी अवधि' : 'Effective Period',
      accessor: 'effectiveFrom',
      render: (r) => (
        <div className="small muted">
          <span>{r.effectiveFrom ? new Date(r.effectiveFrom).toLocaleDateString(locale) : (isHindi ? 'तत्काल' : 'Immediate')}</span>
          {r.effectiveTo && <span> &rarr; {new Date(r.effectiveTo).toLocaleDateString(locale)}</span>}
        </div>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (r) => (
        <Button size="sm" variant="outline" icon={Edit3} onClick={() => handleOpenEdit(r)}>
          {isHindi ? 'संपादित करें' : 'Edit'}
        </Button>
      ),
    },
  ];

  return (
    <div className="oem-pricing-page space-y-6">
      <PageHeader
        title={isHindi ? 'राज्यवार मूल्य' : 'State-wise Prices'}
        subtitle={isHindi ? 'राज्य अधिकतम दरें, स्थानीय रोड टैक्स समायोजन और प्रकाशित दर अनुबंध प्रबंधित करें' : 'Manage state ceiling rates, local road tax offsets, and published rate contracts'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'राज्य मूल्य निर्धारण' : 'State Pricing' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {isHindi ? 'सिंक करें' : 'Sync'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={PlusCircle}
              onClick={handleOpenCreate}
            >
              {isHindi ? 'राज्य मूल्य निर्धारित करें' : 'Set State Prices'}
            </Button>
          </div>
        }
      />

      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover-text-ok cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap gap-2 justify-between items-center mb-3">
          <div className="flex gap-2 items-center flex-1 max-w-lg">
            <select
              className="form-control w-48"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी राज्य' : 'All States'}</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              className="form-control w-64"
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी वाहन मॉडल' : 'All Vehicle Models'}</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              className="form-control w-36"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
              <option value="PUBLISHED">{isHindi ? 'प्रकाशित' : 'Published'}</option>
              <option value="DRAFT">{isHindi ? 'प्रारूप' : 'Draft'}</option>
              <option value="INACTIVE">{isHindi ? 'निष्क्रिय' : 'Inactive'}</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={prices}
          loading={isLoading}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? prices.length,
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
          emptyTitle={isHindi ? 'कोई राज्य मूल्य अनुसूची नहीं मिली' : 'No state pricing schedules found'}
          emptyText={isHindi ? 'आपके फ़िल्टर से मेल खाने वाला कोई राज्य मूल्य स्तर नहीं मिला।' : 'No state pricing tiers found matching your filter.'}
        />
      </Card>
    </div>
  );
}
