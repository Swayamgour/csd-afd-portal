import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { RefreshCw, Filter, PlusCircle, Edit3, CheckCircle2, AlertCircle, X, Send, FileSpreadsheet } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import CatalogToolbar from '../../components/common/CatalogToolbar.jsx';
import ExcelImportModal from '../../components/common/ExcelImportModal.jsx';
import { ProductCell, PriceCell } from '../../components/common/ProductGrid.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetCategoriesQuery } from '../../redux/api/productApi.js';
import { useGetOemProductsQuery, useResubmitOemProductMutation, useImportOemProductsExcelMutation } from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function OemProducts() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [formError, setFormError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [toastMessage, setToastMessage] = useState(null);
  const location = useLocation();

  // message sent by the product form after "Submit for approval" / "Send update for approval"
  React.useEffect(() => {
    if (location.state?.toast) {
      setToastMessage(location.state.toast);
      navigate(location.pathname, { replace: true, state: null });
      const t = setTimeout(() => setToastMessage(null), 6000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (debouncedSearch) p.q = debouncedSearch;
    if (categoryFilter) p.categoryId = categoryFilter;
    if (statusFilter.startsWith('approval:')) p.approval = statusFilter.slice(9);
    else if (statusFilter) p.status = statusFilter;
    return p;
  }, [debouncedSearch, categoryFilter, statusFilter, page, pageSize]);

  const {
    data: productsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemProductsQuery(queryParams);

  const { data: categories = [] } = useGetCategoriesQuery();

  const [resubmitProduct, { isLoading: isResubmitting }] = useResubmitOemProductMutation();
  const [importOemProductsExcel] = useImportOemProductsExcelMutation();

  const products = productsData?.items || [];
  const meta = productsData?.meta || {};

  const handleOpenCreate = () => {
    navigate('/oem/products/new');
  };

  const handleOpenEdit = (prod) => {
    navigate(`/oem/products/${prod._id || prod.id}/edit`);
  };


  // rejected NEW product, corrected -> back to the approval queue
  const handleResubmit = async (product) => {
    try {
      await resubmitProduct(product._id).unwrap();
      setToastMessage(
        isHindi
          ? `उत्पाद "${product.name}" सीएसडी मुख्यालय अनुमोदन के लिए पुनः सबमिट किया गया।`
          : `Product "${product.name}" resubmitted for CSD HO approval.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err) {
      setFormError(err?.data?.message || err?.message || (isHindi ? 'उत्पाद पुनः सबमिट करने में विफल।' : 'Failed to resubmit product.'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'वाहन मॉडल' : 'Vehicle Model',
      accessor: 'name',
      render: (r) => <ProductCell product={r} />,
    },
    {
      header: isHindi ? 'सीएसडी इंडेक्स / SKU' : 'CSD Index / SKU',
      accessor: 'sku',
      render: (r) => (
        <div>
          <div className="font-mono small font-semibold text-brand">{r.indexNo || r.sku}</div>
          {r.nomenclature && <div className="muted small truncate maxw-xs">{r.nomenclature}</div>}
        </div>
      ),
    },
    {
      header: isHindi ? 'वेरिएंट / ईंधन' : 'Variant / Fuel',
      accessor: 'variant',
      render: (r) => (
        <span className="small text-slate-700">
          {r.variant || (isHindi ? 'मानक' : 'Standard')} {r.fuelType ? `· ${r.fuelType}` : ''}
        </span>
      ),
    },
    {
      header: isHindi ? 'सीएसडी दर' : 'CSD Rate',
      accessor: 'price',
      render: (r) => <PriceCell product={r} />,
    },
    {
      header: isHindi ? 'नागरिक MRP' : 'Civilian MRP',
      accessor: 'mrp',
      render: (r) => (
        <span className="small font-mono text-slate-400 line-through">
          {r.mrp ? formatCurrency(r.mrp) : '—'}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => {
        const ap = r.approval;
        if (ap?.status === 'PENDING') {
          const isUpd = ap.type === 'UPDATE';
          const ch = ap.pendingChanges || {};
          return (
            <div>
              <span className="badge status-badge">{isHindi ? 'प्रारूप' : 'Draft'}</span>
              <span className="micro muted block">
                {isUpd
                  ? (isHindi ? 'सीएसडी मुख्यालय सत्यापन की प्रतीक्षा में अपडेट' : 'Update waiting for CSD HO verification')
                  : (isHindi ? 'सीएसडी मुख्यालय अनुमोदन की प्रतीक्षा में नया उत्पाद' : 'New product waiting for CSD HO approval')}
              </span>
              {isUpd && ch.price !== undefined && (
                <span className="micro block">{isHindi ? 'नया मूल्य:' : 'New price:'} {formatCurrency(ch.price)}</span>
              )}
            </div>
          );
        }
        if (ap?.status === 'REJECTED') {
          return (
            <div>
              <span className="badge status-badge status-rejected">
                {ap.type === 'UPDATE' ? (isHindi ? 'अपडेट अस्वीकृत' : 'Update rejected') : (isHindi ? 'अस्वीकृत' : 'Rejected')}
              </span>
              {ap.remarks && <span className="micro muted block">{ap.remarks}</span>}
            </div>
          );
        }
        return <StatusBadge status={r.status} />;
      },
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="outline"
            icon={Edit3}
            onClick={() => handleOpenEdit(r)}
            title={isHindi ? 'मूल्य और छवियां अपडेट करें' : 'Update price and images'}
          >
            {isHindi ? 'संपादित करें' : 'Edit'}
          </Button>
          {r.approval?.status === 'REJECTED' && r.approval?.type === 'NEW' && (
            <Button
              size="sm"
              variant="primary"
              icon={Send}
              loading={isResubmitting}
              onClick={() => handleResubmit(r)}
              title={isHindi ? 'सुधारे गए उत्पाद को पुनः सीएसडी मुख्यालय भेजें' : 'Send the corrected product to CSD HO again'}
            >
              {isHindi ? 'पुनः सबमिट करें' : 'Resubmit'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="oem-products-page space-y-6">
      <PageHeader
        title={isHindi ? 'OEM कैटलॉग श्रृंखला व सूचीबद्ध उत्पाद' : 'OEM Catalog Lineup & Empaneled Products'}
        subtitle={isHindi ? 'वाहन वेरिएंट, सीएसडी इंडेक्स दरें और दर अनुबंध सूचीबद्ध स्थिति प्रबंधित करें' : 'Manage automobile variants, CSD index rates, and rate contract empanelment status'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'उत्पाद कैटलॉग' : 'Product Catalog' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={FileSpreadsheet}
              onClick={() => navigate('/oem/excel-import')}
            >
              {isHindi ? 'एक्सेल अपलोड करें' : 'Upload Excel'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={PlusCircle}
              onClick={handleOpenCreate}
            >
              {isHindi ? 'नया उत्पाद जोड़ें' : 'Add New Product'}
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

      {formError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span className="font-medium">{formError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormError('')}
            className="text-red-600 hover-text-bad cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <Card>
        <CatalogToolbar
          search={searchTerm}
          onSearchChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          searchPlaceholder={isHindi ? 'मॉडल नाम, SKU या इंडेक्स से कैटलॉग खोजें...' : 'Search catalog by model name, SKU, or index...'}
          category={categoryFilter}
          onCategoryChange={(val) => {
            setCategoryFilter(val);
            setPage(1);
          }}
          categories={categories}
          allLabel={isHindi ? 'सभी श्रेणियां' : 'All Categories'}
          onRefresh={() => refetch()}
          refreshing={isFetching}
          filterIcon={Filter}
        />

        <div className="flex gap-1 mb-2 px-2">
          {[
            { key: '', label: isHindi ? 'सभी' : 'All' },
            { key: 'approval:PENDING', label: isHindi ? 'अनुमोदन प्रतीक्षित' : 'Waiting for approval' },
            { key: 'approval:REJECTED', label: isHindi ? 'अस्वीकृत' : 'Rejected' },
            { key: 'ACTIVE', label: isHindi ? 'सक्रिय' : 'Active' },
            { key: 'INACTIVE', label: isHindi ? 'निष्क्रिय' : 'Inactive' },
          ].map((chip) => (
            <button
              key={chip.key}
              type="button"
              className={`btn sm ${statusFilter === chip.key ? 'primary' : 'out'}`}
              onClick={() => {
                setStatusFilter(chip.key);
                setPage(1);
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <DataTable
          columns={columns}
          data={products}
          loading={isLoading}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? products.length,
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
          emptyTitle={isHindi ? 'कैटलॉग में कोई उत्पाद नहीं' : 'No products in catalog'}
          emptyText={isHindi ? 'आपकी खोज या फ़िल्टर मानदंड से कोई उत्पाद मेल नहीं खाता।' : 'No products matched your search or filter criteria.'}
        />
      </Card>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          refetch();
        }}
        onImport={importOemProductsExcel}
        templateUrl="/api/v1/oem/products/import-template"
        title={isHindi ? 'OEM उत्पाद एवं राज्य मूल्य एक्सेल आयात' : 'OEM Product & State Pricing Excel Import'}
      />
    </div>
  );
}
