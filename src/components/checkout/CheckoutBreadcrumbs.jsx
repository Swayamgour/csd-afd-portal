import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export function CheckoutBreadcrumbs() {
  const { t } = useTranslation();
  const steps = [
    { step: 1, label: t('checkout.breadcrumbs.productSelection'), state: 'completed' },
    { step: 2, label: t('checkout.breadcrumbs.eligibilityVerified'), state: 'completed' },
    { step: 3, label: t('checkout.breadcrumbs.demandLodgement'), state: 'current' },
    { step: 4, label: t('checkout.breadcrumbs.depotApproval'), state: 'upcoming' },
    { step: 5, label: t('checkout.breadcrumbs.paymentAndSupplyOrder'), state: 'upcoming' },
  ];

  return (
    <>
      <nav aria-label="Breadcrumb" className="checkout-breadcrumb-nav">
        <ol className="checkout-breadcrumb-list">
          <li><Link to="/" className="checkout-breadcrumb-link">{t('checkout.breadcrumbs.home')}</Link></li>
          <li><ChevronRight size={13} /></li>
          <li><Link to="/products" className="checkout-breadcrumb-link">{t('checkout.breadcrumbs.products')}</Link></li>
          <li><ChevronRight size={13} /></li>
          <li><span aria-current="page" className="checkout-breadcrumb-active">{t('checkout.breadcrumbs.checkout')}</span></li>
        </ol>
      </nav>

      <div className="checkout-progress-card">
        <div className="checkout-progress-row">
          {steps.map((s, idx) => (
            <div key={s.step} className="checkout-step-item">
              <div className={`checkout-step-badge ${s.state}`}>
                {s.state === 'completed' ? <CheckCircle2 size={16} /> : s.step}
              </div>
              <span className={`checkout-step-label ${s.state}`}>
                {s.label}
              </span>
              {idx < 4 && <ChevronRight size={14} color="#cbd5e1" />}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default CheckoutBreadcrumbs;
