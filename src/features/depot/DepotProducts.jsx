import React, { useState, useMemo } from 'react';
import { RefreshCw, Layers } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import CatalogToolbar from '../../components/common/CatalogToolbar.jsx';
import { ProductCell, CategoryBadge, PriceCell } from '../../components/common/ProductGrid.jsx';

import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../redux/api/productApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function DepotProducts() {
  const { t, isHindi } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [categoryFilter, setCategoryFilter] = useState('');

  const queryParams = useMemo(() => {
    const p = { limit: 100, status: 'ACTIVE' };
    if (debouncedSearch) p.q = debouncedSearch;
    if (categoryFilter) p.categoryId = categoryFilter;
    return p;
  }, [debouncedSearch, categoryFilter]);

  const { data: productsData, isLoading, isFetching, refetch } = useGetProductsQuery(queryParams);
  const { data: categories = [] } = useGetCategoriesQuery();

  const products = useMemo(() => {
    if (Array.isArray(productsData?.items)) return productsData.items;
    if (Array.isArray(productsData?.data?.items)) return productsData.data.items;
    if (Array.isArray(productsData?.data)) return productsData.data;
    if (Array.isArray(productsData)) return productsData;
    return [];
  }, [productsData]);

  const columns = [
    {
      header: isHindi ? 'वाहन / उपकरण मॉडल' : 'Vehicle / Appliance Model',
      accessor: 'name',
      render: (r) => <ProductCell product={r} />,
    },
    {
      header: isHindi ? 'ब्रांड / OEM' : 'Brand / OEM',
      accessor: 'brandId',
      render: (r) => (
        <span className="text-xs font-medium text-slate-700">
          {r.oemId?.name || r.brandId?.name || r.brand || 'Authorized OEM'}
        </span>
      ),
    },
    {
      header: t('common.category'),
      accessor: 'categoryId',
      render: (r) => <CategoryBadge product={r} />,
    },
    {
      header: isHindi ? 'डिपो रियायती दर' : 'Depot Concessional Rate',
      accessor: 'priceToCustomer',
      render: (r) => <PriceCell product={r} />,
    },
    {
      header: isHindi ? 'इंजन / विनिर्देश' : 'Engine / Specs',
      accessor: 'engineCapacity',
      render: (r) => (
        <span className="text-xs font-mono text-slate-600">
          {r.engineCapacity ? `${r.engineCapacity} cc` : r.attributes?.engine || r.engine || '-'}
        </span>
      ),
    },
    {
      header: isHindi ? 'ईंधन प्रकार' : 'Fuel Type',
      accessor: 'fuelType',
      render: (r) => {
        const f = r.fuelType || (Array.isArray(r.fuel) ? r.fuel.join(', ') : r.fuel || '-');
        return <span className="text-xs text-slate-700">{f}</span>;
      },
    },
    {
      header: isHindi ? 'आवंटन स्थिति' : 'Allotment Status',
      accessor: 'status',
      render: (r) => (
        <Badge variant={r.status === 'ACTIVE' || !r.status ? 'success' : 'neutral'}>
          {r.status === 'ACTIVE' || !r.status ? (isHindi ? 'डिपो में सक्रिय' : 'Active in Depot') : (isHindi ? 'निष्क्रिय' : 'Inactive')}
        </Badge>
      ),
    },
  ];

  return (
    <div className="depot-products-page space-y-6">
      <PageHeader
        title={isHindi ? 'क्षेत्रीय डिपो आवंटित उत्पाद कैटलॉग' : 'Regional Depot Allotted Product Catalogue'}
        subtitle={isHindi ? 'इस क्षेत्रीय सीएसडी डिपो के माध्यम से डिलीवरी, स्टॉक आवंटन और बिलिंग हेतु अधिकृत मॉडल' : 'Catalog models authorized for delivery, stock allotment, and billing through this regional CSD depot'}
        breadcrumbs={[
          { label: isHindi ? 'डिपो पोर्टल' : 'Depot Portal', href: '/depot/dashboard' },
          { label: isHindi ? 'उत्पाद कैटलॉग' : 'Product Catalogue' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {isHindi ? 'कैटलॉग सिंक करें' : 'Sync Catalogue'}
          </Button>
        }
      />

      <Card>
        <CatalogToolbar
          search={searchTerm}
          onSearchChange={(e) => setSearchTerm(e.target.value)}
          searchPlaceholder={isHindi ? 'मॉडल, SKU या इंडेक्स से डिपो कैटलॉग खोजें...' : 'Search depot catalogue by model, SKU, or index...'}
          category={categoryFilter}
          onCategoryChange={setCategoryFilter}
          categories={categories}
          allLabel={isHindi ? 'सभी श्रेणियां' : 'All Categories'}
          showCategoryCode
          onRefresh={() => refetch()}
          refreshing={isFetching}
          filterIcon={Layers}
        />

        <DataTable
          columns={columns}
          data={products}
          loading={isLoading}
          emptyText={isHindi ? 'इस डिपो कैटलॉग में आपकी खोज से कोई उत्पाद नहीं मिला।' : 'No products matched your search in this depot catalogue.'}
        />
      </Card>
    </div>
  );
}
