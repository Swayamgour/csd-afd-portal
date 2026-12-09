import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/Store.jsx';
import { EmptyState, UnavailableState } from '../components/common/States.jsx';
import { priceText } from '../data/utils.js';
import PriceLock, { useCanSeePrice } from '../components/PriceLock.jsx';
import { useStoreProducts } from '../hooks/useStoreProducts.js';
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from '../i18n/index.js';

export default function Cart() {
  const { cart, removeCart } = useStore();
  const canSeePrice = useCanSeePrice();
  const { t } = useTranslation();
  const { products, isLoading, isError, refetch } = useStoreProducts();

  const items = cart
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean);

  if (!cart.length) {
    return (
      <div className="wrap">
        <EmptyState
          title={t('public.cart.emptyTitle')}
          text={t('public.cart.emptyText')}
          action={<Link className="btn" to="/products">{t('public.cart.browseCatalogue')}</Link>}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="wrap">
        <Loader label={t('common.actions.loading')} onRetry={refetch} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="wrap">
        <UnavailableState
          title={t('public.home.productsUnavailable')}
          text={t('public.home.productsUnavailableText')}
          onRetry={refetch}
        />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="wrap">
        <EmptyState
          title={t('public.cart.emptyTitle')}
          text={t('public.cart.emptyText')}
          action={<Link className="btn" to="/products">{t('public.cart.browseCatalogue')}</Link>}
        />
      </div>
    );
  }

  return (
    <div className="wrap">
      <h1>{t('public.cart.title')}</h1>
      <ul className="panel list">
        {items.map((p) => (
          <li key={p.id} className="between">
            <span>
              <strong>{p.name}</strong>
              <br />
              {canSeePrice ? priceText(p) : <PriceLock />}
            </span>
            <button className="btn sm ghost" onClick={() => removeCart(p.id)}>
              {t('public.cart.remove')} ({p.name})
            </button>
          </li>
        ))}
      </ul>
      <p className="muted">{t('public.cart.subtitle')}</p>
    </div>
  );
}
