import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ShieldCheck, ShoppingCart } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';

import DataTable from '../../components/common/DataTable.jsx';
import CatalogToolbar from '../../components/common/CatalogToolbar.jsx';
import ProductGrid, { ProductCell, CategoryBadge, PriceCell, getProductBrand, getProductPrice, getProductMrp } from '../../components/common/ProductGrid.jsx';
import { ErrorState } from '../../components/common/States.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../redux/api/productApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { useTranslation } from '../../i18n/index.js';

const LOCAL_FALLBACK = '/assets/maruti1.png';

export const BeneficiaryProducts = () => {
  const { t, isHindi } = useTranslation();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [category, setCategory] = useState('');
  const [view, setView] = useState('table');

  const isPendingApproval =
    user?.role === 'BENEFICIARY' &&
    (user.status === 'Pending' ||
      user.status === 'PENDING' ||
      user.verificationStatus === 'PENDING' ||
      user.adminApproval === 'PENDING');

  const { data: productsData, isLoading, isFetching, isError, error, refetch } = useGetProductsQuery({
    search: debouncedSearch || undefined,
    category: category || undefined,
    limit: 50
  });
  const { data: categories = [] } = useGetCategoriesQuery();
  const products = productsData?.items || [];

  const renderActions = (p) => {
    const id = p._id || p.id;
    return (
      <>
        <Link to={`/products/${id}`} className="btn sm out">
          {t('common.details')}
        </Link>
        {!isPendingApproval ? (
          <Link to={`/checkout?productId=${id}`} className="btn sm">
            <ShoppingCart size={14} aria-hidden="true" />
            <span>{isHindi ? 'AFD खरीदें' : 'Buy AFD'}</span>
          </Link>
        ) : (
          <button type="button" className="btn sm out" disabled title={isHindi ? 'खाता सत्यापन लंबित है' : 'Account verification pending'}>
            {isHindi ? 'लंबित' : 'Pending'}
          </button>
        )}
      </>
    );
  };

  const columns = [
    {
      header: isHindi ? 'उत्पाद विवरण' : 'Product Item',
      accessor: 'name',
      render: (r) => <ProductCell product={r} fallback={LOCAL_FALLBACK} />
    },
    { header: isHindi ? 'ब्रांड / OEM' : 'Brand / OEM', accessor: 'brand', render: (r) => <span className="catalog-brand">{getProductBrand(r)}</span> },
    { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category', render: (r) => <CategoryBadge product={r} /> },
    {
      header: isHindi ? 'सीएसडी रियायती दर' : 'CSD Concessional Rate',
      accessor: 'price',
      render: (r) => {
        const csd = getProductPrice(r);
        const mrp = getProductMrp(r);
        return (
          <div className="catalog-price-stack">
            <PriceCell product={r} />
            {mrp > csd && <span className="catalog-save">{isHindi ? `बचत ${formatCurrency(mrp - csd)}` : `Save ${formatCurrency(mrp - csd)}`}</span>}
          </div>
        );
      }
    },
    {
      header: t('common.actions'),
      accessor: 'actions',
      className: 'text-right',
      render: (r) => <div className="catalog-row-actions">{renderActions(r)}</div>
    }
  ];

  return (
    <div className="beneficiary-products-page">
      <PageHeader
        title={isHindi ? 'अधिकृत AFD उत्पाद कैटलॉग' : 'Authorized AFD Product Catalogue'}
        subtitle={isHindi ? 'रियायती सीएसडी एक्स-शोरूम मूल्य पर पात्र चार-पहिया, दो-पहिया और घरेलू उपकरण' : 'Entitled four-wheelers, two-wheelers, and white goods with concessional CSD ex-showroom pricing'}
        breadcrumbs={[
          { label: isHindi ? 'लाभार्थी' : 'Beneficiary', href: '/beneficiary/dashboard' },
          { label: t('common.products') }
        ]}
        actions={
          <Link to="/beneficiary/eligibility" className="btn sm out">
            {isHindi ? 'रैंक पात्रता जांचें' : 'Check Rank Entitlement'}
          </Link>
        }
      />

      {/* Mandatory Pending Approval Notice */}
      {isPendingApproval && (
        <div className="beneficiary-pending-card">
          <div className="beneficiary-pending-icon-circle">
            <Clock size={20} />
          </div>
          <div className="portal-flex-1">
            <div className="portal-flex-center mb-0-5">
              <h4 className="beneficiary-pending-heading">
                {isHindi ? 'कैटलॉग अवलोकन मोड · खाता व्यवस्थापक सत्यापन लंबित' : 'Catalogue Browsing Mode · Account Pending Administrator Verification'}
              </h4>
              {user?.isEmailVerified && (
                <span className="beneficiary-verified-tag">
                  <ShieldCheck size={11} /> {isHindi ? 'ईमेल सत्यापित' : 'Email Verified'}
                </span>
              )}
            </div>
            <p className="beneficiary-pending-desc">
              {isHindi
                ? 'आप उत्पाद और विनिर्देश देख सकते हैं। व्यवस्थापक सत्यापन के बाद चेकआउट और मांग निर्माण सक्षम हो जाएगा।'
                : 'You can explore products and specifications. Checkout and demand creation will be enabled upon administrator verification.'}
            </p>
          </div>
        </div>
      )}

      <Card className="catalog-card-shell">
        <CatalogToolbar
          search={search}
          onSearchChange={(e) => setSearch(e.target.value)}
          searchPlaceholder={isHindi ? 'वाहन नाम, मॉडल, SKU या ब्रांड से खोजें...' : 'Search by vehicle name, model, SKU, or brand...'}
          category={category}
          onCategoryChange={setCategory}
          categories={categories}
          getCategoryValue={(c) => c.code || c._id}
          onRefresh={() => refetch()}
          refreshing={isFetching}
          view={view}
          onViewChange={setView}
        />

        {isError ? (
          <ErrorState title={isHindi ? 'उत्पाद लोड करने में विफल' : 'Failed to Load Products'} message={getErrorMessage(error)} onRetry={() => refetch()} />
        ) : view === 'grid' ? (
          <ProductGrid
            products={products}
            loading={isLoading}
            fallback={LOCAL_FALLBACK}
            renderActions={renderActions}
          />
        ) : (
          <DataTable
            columns={columns}
            data={products}
            loading={isLoading}
            emptyText={isHindi ? 'कोई उत्पाद नहीं मिला। कृपया अपनी खोज या श्रेणी फ़िल्टर बदलें।' : 'No products found. Try adjusting your search query or category filter.'}
          />
        )}
      </Card>
    </div>
  );
};

export default BeneficiaryProducts;
