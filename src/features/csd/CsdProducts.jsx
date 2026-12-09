import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Search, Edit3, CheckCircle2, Package, RefreshCw, Car, Bike, Check, X, FileSpreadsheet } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';

import ExcelImportModal from '../../components/common/ExcelImportModal.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useGetProductsQuery, useGetCategoriesQuery, useUpdateProductMutation, useDeleteProductMutation, useCreateProductMutation, useImportProductsExcelMutation } from '../../redux/api/productApi.js';
import { useGetOemsQuery } from '../../redux/api/orgApi.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdProducts() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [oemFilter, setOemFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [toast, setToast] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Query parameters for dynamic backend catalogue
  const queryParams = useMemo(() => {
    const p = { limit: 100 };
    if (debouncedSearch) p.q = debouncedSearch;
    if (categoryFilter && categoryFilter !== 'all') p.categoryId = categoryFilter;
    if (oemFilter && oemFilter !== 'all') p.oemId = oemFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [debouncedSearch, categoryFilter, oemFilter, statusFilter]);

  const {
    data: productsData,
    isLoading: loadingProducts,
    isFetching,
    refetch,
  } = useGetProductsQuery(queryParams);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: oems = [] } = useGetOemsQuery();

  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [importProductsExcel] = useImportProductsExcelMutation();
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const productsList = useMemo(() => {
    if (Array.isArray(productsData)) return productsData;
    if (Array.isArray(productsData?.items)) return productsData.items;
    if (Array.isArray(productsData?.data?.items)) return productsData.data.items;
    if (Array.isArray(productsData?.data)) return productsData.data;
    return [];
  }, [productsData]);

  const pagedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return productsList.slice(start, start + pageSize);
  }, [productsList, page, pageSize]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // Helper to ensure clean Rupees format even if legacy data had Lakhs (e.g. 4.7 -> 470000)
  const getDisplayPrice = (val) => {
    const n = Number(val) || 0;
    if (n > 0 && n < 1000) {
      return n * 100000;
    }
    return n;
  };

  // KPI calculations from live database
  const kpiStats = useMemo(() => {
    const total = productsList.length;
    const active = productsList.filter((p) => p.status === 'ACTIVE' || !p.status).length;
    const fourWheelers = productsList.filter(
      (p) =>
        p.afdType === 'AFD_I' &&
        (p.categoryId?.code === 'CAR' ||
          p.categoryId?.name?.toLowerCase().includes('car') ||
          p.variant?.toLowerCase().includes('suv') ||
          p.variant?.toLowerCase().includes('hatchback'))
    ).length;
    const twoWheelers = productsList.filter(
      (p) =>
        p.categoryId?.code === 'BIKE' ||
        p.categoryId?.name?.toLowerCase().includes('bike') ||
        p.categoryId?.name?.toLowerCase().includes('motorcycle')
    ).length;

    return [
      {
        title: isHindi ? 'कुल AFD उत्पाद' : 'Total AFD Products',
        value: total,
        subtitle: isHindi ? 'सूचीबद्ध मॉडल' : 'Catalogued Models',
        icon: Package,
        variant: 'primary',
      },
      {
        title: isHindi ? 'कैटलॉग में सक्रिय' : 'Active in Catalogue',
        value: active,
        subtitle: isHindi ? `${total > 0 ? Math.round((active / total) * 100) : 0}% सक्रिय दर` : `${total > 0 ? Math.round((active / total) * 100) : 0}% Active Rate`,
        icon: CheckCircle2,
        variant: 'success',
      },
      {
        title: isHindi ? 'चार-पहिया (कारें)' : 'Four-Wheelers (Cars)',
        value: fourWheelers,
        subtitle: isHindi ? 'AFD-I कोटा' : 'AFD-I Quota',
        icon: Car,
        variant: 'warning',
      },
      {
        title: isHindi ? 'दो-पहिया व अन्य' : 'Two-Wheelers & Others',
        value: twoWheelers || total - fourWheelers,
        subtitle: isHindi ? 'पात्र उत्पाद' : 'Entitled Products',
        icon: Bike,
        variant: 'default',
      },
    ];
  }, [productsList, isHindi]);

  const openCreateModal = () => {
    navigate('/csd/products/new');
  };

  const openEditModal = (p) => {
    navigate(`/csd/products/${p._id || p.id}/edit`);
  };

  const handleToggleStatus = async (product) => {
    const nextStatus = product.status === 'ACTIVE' || !product.status ? 'INACTIVE' : 'ACTIVE';
    try {
      await updateProduct({
        id: product._id || product.id,
        status: nextStatus,
      }).unwrap();
      showToast(
        isHindi
          ? `उत्पाद "${product.name}" की स्थिति ${nextStatus === 'ACTIVE' ? 'सक्रिय' : 'निष्क्रिय'} की गई।`
          : `Product "${product.name}" marked as ${nextStatus}.`
      );
    } catch (err) {
      alert(err?.data?.message || (isHindi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status'));
    }
  };


  const columns = [
    {
      header: isHindi ? 'उत्पाद विवरण' : 'Product Details',
      accessor: 'name',
      width: '280px',
      render: (row) => {
        const img = row.images?.[0] || row.image || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=200';
        const brandName = row.oemId?.name || row.brandId?.name || row.brand || (isHindi ? 'अधिकृत OEM' : 'Authorized OEM');
        const variantText = row.variant || row.type || '';
        return (
          <div className="csd-product-cell">
            <img
              src={img}
              alt={row.name || 'Product'}
              className="product-table-thumb"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=200';
              }}
            />
            <div className="csd-product-info">
              <strong className="csd-product-title" title={row.name}>
                {row.name}
              </strong>
              <span className="csd-product-subtitle">
                <span>{brandName}</span>
                {variantText && <span>· {variantText}</span>}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      header: isHindi ? 'इंडेक्स / SKU' : 'Index / SKU',
      accessor: 'sku',
      width: '120px',
      render: (row) => (
        <span className="csd-code-badge" title={isHindi ? 'AFD आइटम इंडेक्स कोड' : 'AFD Item Index Code'}>
          {row.indexNo || row.sku || 'N/A'}
        </span>
      ),
    },
    {
      header: isHindi ? 'श्रेणी' : 'Category',
      accessor: 'categoryId',
      width: '110px',
      render: (row) => {
        const catName = row.categoryId?.name || row.category || 'CAR';
        const catCode = row.categoryId?.code || '';
        return (
          <span className="csd-cat-badge">
            {catCode || catName}
          </span>
        );
      },
    },
    {
      header: isHindi ? 'सीएसडी रियायती मूल्य' : 'CSD Concessional Price',
      accessor: 'price',
      width: '150px',
      render: (row) => {
        const finalVal = getDisplayPrice(row.priceToCustomer || row.price || row.lo);
        return (
          <div className="csd-price-block">
            <span className="csd-price-val">
              {formatCurrency(finalVal)}
            </span>
            <span className="csd-price-hint">{isHindi ? 'रियायती शुद्ध मूल्य' : 'Concessional Net'}</span>
          </div>
        );
      },
    },
    {
      header: isHindi ? 'नागरिक MRP' : 'Civil MRP',
      accessor: 'mrp',
      width: '110px',
      render: (row) => {
        const mrpVal = getDisplayPrice(row.mrp || row.hi);
        return (
          <span className="csd-mrp-val">
            {mrpVal ? formatCurrency(mrpVal) : '—'}
          </span>
        );
      },
    },
    {
      header: isHindi ? 'इंजन / विनिर्देश' : 'Engine / Specs',
      accessor: 'engineCapacity',
      width: '110px',
      render: (row) => (
        <span className="csd-specs-val">
          {row.engineCapacity ? `${row.engineCapacity} cc` : row.attributes?.engine || row.engine || '—'}
        </span>
      ),
    },
    {
      header: isHindi ? 'ईंधन प्रकार' : 'Fuel Type',
      accessor: 'fuelType',
      width: '95px',
      render: (row) => {
        const f = row.fuelType || (Array.isArray(row.fuel) ? row.fuel.join(', ') : row.fuel || '—');
        return <span className="csd-fuel-val">{f}</span>;
      },
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      width: '100px',
      render: (row) => {
        const isActive = row.status === 'ACTIVE' || !row.status;
        return (
          <span className={isActive ? 'csd-badge-active' : 'csd-badge-inactive'}>
            {isActive ? (isHindi ? 'सक्रिय' : 'ACTIVE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}
          </span>
        );
      },
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      width: '150px',
      render: (row) => {
        const isActive = row.status === 'ACTIVE' || !row.status;
        return (
          <div className="csd-action-row">
            <button
              type="button"
              className="csd-btn-action-edit"
              onClick={() => openEditModal(row)}
              title={isHindi ? 'उत्पाद विवरण संपादित करें' : 'Edit Product Details'}
            >
              <Edit3 size={13} />
              <span>{isHindi ? 'संपादित करें' : 'Edit'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleStatus(row)}
              className={isActive ? 'csd-btn-action-delete' : 'csd-btn-action-activate'}
              title={isActive ? (isHindi ? 'उत्पाद निष्क्रिय करें' : 'Deactivate Product') : (isHindi ? 'उत्पाद सक्रिय करें' : 'Activate Product')}
            >
              {isActive ? <X size={13} /> : <Check size={13} />}
              <span>{isActive ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}</span>
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="csd-module-page">
      {toast && (
        <div className="portal-toast-fixed">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      )}

      <PageHeader
        title={isHindi ? 'सीएसडी AFD उत्पाद कैटलॉग प्रबंधन' : 'CSD AFD Product Catalogue Management'}
        subtitle={isHindi ? 'अनुमोदित निर्माता वाहन मॉडल, स्वीकृत रियायती मूल्य और AFD कोटा श्रेणियां बनाए रखें।' : 'Maintain approved manufacturer vehicle models, sanctioned concessional prices, and AFD quota categories.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'उत्पाद कैटलॉग' : 'Product Catalogue' },
        ]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'उत्पाद सिंक करें' : 'Sync Products')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/csd/excel-import')}>
              <FileSpreadsheet size={14} className="mr-xs" /> {isHindi ? 'एक्सेल अपलोड करें' : 'Upload Excel'}
            </Button>
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <PlusCircle size={14} className="mr-xs" /> {isHindi ? 'नया उत्पाद जोड़ें' : 'Catalogue New Product'}
            </Button>
          </div>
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
            icon={kpi.icon}
            variant={kpi.variant}
          />
        ))}
      </div>

      {/* Main Table Card with Integrated Search & Filter Bar */}
      <Card
        title={isHindi ? 'अनुमोदित AFD उत्पाद निर्देशिका' : 'Approved AFD Product Directory'}
        subtitle={isHindi ? `सर्वर डेटाबेस से प्राप्त ${productsList.length} आइटम प्रदर्शित` : `Showing ${productsList.length} items actively retrieved from server database`}
        actions={
          <div className="csd-toolbar-actions">
            <span className="csd-count-pill">
              {isHindi ? `${productsList.length} मॉडल सूचीबद्ध` : `${productsList.length} Models Catalogued`}
            </span>
          </div>
        }
      >
        {/* Search & Filter Toolbar */}
        <div className="csd-products-toolbar">
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder={isHindi ? 'मॉडल, SKU, ब्रांड, बॉडी प्रकार से खोजें...' : 'Search by model, SKU, brand, body type...'}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="form-control"
            />
          </div>

          <div className="csd-filter-group">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="form-control"
              aria-label={isHindi ? 'श्रेणी के अनुसार फ़िल्टर करें' : 'Filter by Category'}
            >
              <option value="all">{isHindi ? 'सभी श्रेणियां' : 'All Categories'}</option>
              {categories.map((c) => (
                <option key={c._id || c.code} value={c._id || c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>

            {/* OEM Filter */}
            <select
              value={oemFilter}
              onChange={(e) => {
                setOemFilter(e.target.value);
                setPage(1);
              }}
              className="form-control"
              aria-label={isHindi ? 'OEM के अनुसार फ़िल्टर करें' : 'Filter by OEM'}
            >
              <option value="all">{isHindi ? 'सभी OEM / ब्रांड' : 'All OEMs / Brands'}</option>
              {oems.map((o) => (
                <option key={o._id || o.code} value={o._id || o.code}>
                  {o.name}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="form-control"
              aria-label={isHindi ? 'स्थिति के अनुसार फ़िल्टर करें' : 'Filter by Status'}
            >
              <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
              <option value="ACTIVE">{isHindi ? 'कैटलॉग में सक्रिय' : 'Active in Catalogue'}</option>
              <option value="INACTIVE">{isHindi ? 'निष्क्रिय' : 'Inactive / Deactivated'}</option>
            </select>

            {(categoryFilter !== 'all' || oemFilter !== 'all' || statusFilter || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setOemFilter('all');
                  setStatusFilter('');
                  setSearchTerm('');
                  setPage(1);
                }}
                className="csd-btn-reset-filters"
                title={isHindi ? 'सभी फ़िल्टर रीसेट करें' : 'Reset all filters'}
              >
                {isHindi ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
              </button>
            )}
          </div>
        </div>

        {loadingProducts ? (
          <div className="table-state-cell">
            <Loader label={isHindi ? 'डेटाबेस से कैटलॉग सिंक हो रहा है' : 'Synchronizing catalogue from database'} />
          </div>
        ) : productsList.length === 0 ? (
          <div className="table-state-cell">
            <div className="table-empty">
              <Package size={36} className="text-muted" />
              <h4 className="table-empty-title">{isHindi ? 'फ़िल्टर से कोई उत्पाद मेल नहीं खाता' : 'No products match filter'}</h4>
              <p className="muted small">{isHindi ? 'कृपया अपनी श्रेणी, OEM या खोज मानदंड बदलकर देखें' : 'Try adjusting your category, OEM or search criteria'}</p>
            </div>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={pagedProducts}
            pagination={{
              page,
              pageSize,
              totalItems: productsList.length,
              totalPages: Math.ceil(productsList.length / pageSize) || 1,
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

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          refetch();
        }}
        onImport={importProductsExcel}
        templateUrl="/api/v1/products/import-template"
        title={isHindi ? 'सीएसडी मास्टर उत्पाद व मूल्य निर्धारण एक्सेल आयात' : 'CSD Master Product & Pricing Excel Import'}
      />
    </div>
  );
}
