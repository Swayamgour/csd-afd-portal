import React, { useState, useMemo } from 'react';
import { RefreshCw, Filter } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import CatalogToolbar from '../../components/common/CatalogToolbar.jsx';
import { ProductCell, CategoryBadge, PriceCell } from '../../components/common/ProductGrid.jsx';

import { useGetProductsQuery, useGetCategoriesQuery } from '../../redux/api/productApi.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useTranslation } from '../../i18n/index.js';

export default function UrcProducts() {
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
      header: isHindi ? 'उत्पाद विवरण' : 'Product Item',
      accessor: 'name',
      render: (r) => <ProductCell product={r} />,
    },
    {
      header: isHindi ? 'ब्रांड / OEM' : 'Brand / OEM',
      accessor: 'brand',
      render: (r) => (
        <span className="text-xs font-medium text-slate-700">
          {r.oemId?.name || r.brandId?.name || r.brand || 'Authorized OEM'}
        </span>
      ),
    },
    {
      header: t('common.category'),
      accessor: 'category',
      render: (r) => <CategoryBadge product={r} />,
    },
    {
      header: isHindi ? 'सीएसडी रियायती दर' : 'CSD Concessional Rate',
      accessor: 'priceToCustomer',
      render: (r) => <PriceCell product={r} />,
    },
    {
      header: isHindi ? 'उपलब्धता' : 'Availability',
      accessor: 'status',
      render: (r) => (
        <Badge variant={r.status === 'ACTIVE' || !r.status ? 'success' : 'neutral'}>
          {r.status === 'ACTIVE' || !r.status ? (isHindi ? 'मांग हेतु उपलब्ध' : 'Available for Indent') : (isHindi ? 'बंद' : 'Discontinued')}
        </Badge>
      ),
    },
  ];

  return (
    <div className="urc-products-page space-y-6">
      <PageHeader
        title={isHindi ? 'पात्र उत्पाद कैटलॉग (URC दृश्य)' : 'Entitled Products Catalogue (URC View)'}
        subtitle={isHindi ? 'यूनिट कर्मियों द्वारा मांग सत्यापन और इंडेंट जमा करने के लिए उपलब्ध उत्पाद' : 'Catalogue items available for demand verification and indent submission by unit personnel'}
        breadcrumbs={[
          { label: isHindi ? 'यूआरसी पोर्टल' : 'URC Portal', href: '/urc/dashboard' },
          { label: isHindi ? 'पात्र उत्पाद' : 'Entitled Products' },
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
          searchPlaceholder={isHindi ? 'वाहन मॉडल, ब्रांड या सीएसडी इंडेक्स से खोजें...' : 'Search by vehicle model, brand, or CSD index...'}
          category={categoryFilter}
          onCategoryChange={setCategoryFilter}
          categories={categories}
          allLabel={isHindi ? 'सभी AFD श्रेणियां' : 'All AFD Categories'}
          onRefresh={() => refetch()}
          refreshing={isFetching}
          filterIcon={Filter}
        />

        <DataTable
          columns={columns}
          data={products}
          loading={isLoading}
          emptyText={isHindi ? 'इस श्रेणी में यूआरसी इंडेंट के लिए कोई उत्पाद नहीं मिला।' : 'No products found in this category for URC indent.'}
        />
      </Card>
    </div>
  );
}
