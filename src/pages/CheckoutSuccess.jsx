import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, FileText, Building, Store, CreditCard, ArrowRight, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../i18n/index.js';

export default function CheckoutSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, locale, isHindi } = useTranslation();

  const [demand] = useState(() => {
    if (location.state?.demand) return location.state.demand;
    try {
      const saved = sessionStorage.getItem('csd_last_created_demand');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore parse error
    }
    return null;
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (!demand) {
    return (
      <div className="checkout-success-container text-center py-lg">
        <div className="success-card p-5">
          <h2>{t('checkout.demands.noDemandsTitle')}</h2>
          <p className="muted mb-4">{t('checkout.demands.noDemandsText')}</p>
          <div className="row justify-center gap-2">
            <Link to="/demands" className="btn-primary-action">
              <FileText size={16} /> {t('checkout.successPage.goToMyDemands')}
            </Link>
            <Link to="/products" className="btn-secondary-action">
              {t('checkout.checkout.browseCatalogue')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cleanDemandId = demand.demandNo || demand.id || demand._id;
  const displayAmount = demand.totalAmount || demand.totalPrice || demand.csdPrice || 0;
  const isDirectTransfer = (demand.paymentMethod || '').toLowerCase().includes('bank') || (demand.paymentMethod || '').toLowerCase().includes('direct');

  return (
    <div className="checkout-success-container">
      {/* Top Success Banner */}
      <div className="success-top-card">
        <div className="success-icon-badge">
          <CheckCircle2 size={46} strokeWidth={2.3} />
        </div>

        <span className="success-tag-pill">
          {t('checkout.checkout.successTag')}
        </span>

        <h1 className="success-title">
          {t('checkout.checkout.successTitle')}
        </h1>

        <p className="success-description">
          {t('checkout.successPage.description')}
        </p>

        {/* Highlighted Demand Number Box */}
        <div className="success-demand-box">
          <span className="success-demand-box-label">
            {t('checkout.successPage.officialDemandNo')}
          </span>
          <span className="success-demand-box-value">
            {cleanDemandId}
          </span>
        </div>

        {/* Post-Approval Lifecycle Notice */}
        <div className="csd-alert-banner info alert-banner-max-w" style={{ textAlign: 'left', marginTop: '1.25rem' }}>
          <ShieldCheck size={22} className="alert-banner-icon" color="#1e4fd8" />
          <div>
            <strong style={{ fontSize: '0.95rem' }}>{t('checkout.successPage.nextSteps')}</strong>
            <p className="mb-0 text-xs" style={{ marginTop: '0.35rem', lineHeight: 1.6, color: '#334155' }}>
              1. <strong>{t('checkout.successPage.step1Title')}</strong> {t('checkout.successPage.step1Desc')}<br />
              2. <strong>{t('checkout.successPage.step2Title')}</strong> {t('checkout.successPage.step2Desc')}<br />
              3. <strong>{t('checkout.successPage.step3Title')}</strong> {t('checkout.successPage.step3Desc')}
            </p>
          </div>
        </div>
      </div>

      {/* Demand Summary Card (Section 15 Requirements) */}
      <div className="success-card">
        <div className="checkout-card-header">
          <h2 className="success-card-title success-title-clean">
            <FileText size={18} color="var(--brand)" />
            <span>{t('checkout.successPage.demandParticulars')}</span>
          </h2>
          <span className="checkout-spec-pill" style={{ background: '#eff6ff', color: '#1e40af', fontWeight: 600 }}>
            {t('checkout.successPage.statusPrefix')}: {demand.statusLabel || t('checkout.successPage.pendingDepotApproval')}
          </span>
        </div>

        <div className="beneficiary-read-only-grid">
          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.productVehicle')}
            </div>
            <div className="beneficiary-field-value">
              {demand.productName || demand.productSnapshot?.name}
            </div>
            {(demand.sku || demand.productSnapshot?.sku) && (
              <div className="csd-form-helper-text">
                SKU: <strong>{demand.sku || demand.productSnapshot?.sku}</strong>
                {(demand.color || demand.selectedColor) && ` • ${t('checkout.successPage.colorLabel')}: ${demand.color || demand.selectedColor}`}
              </div>
            )}
          </div>

          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.netAmountPayable')}
            </div>
            <div className="beneficiary-field-value text-success-val">
              ₹ {displayAmount?.toLocaleString(locale)}
            </div>
            <div className="csd-form-helper-text">
              {t('checkout.successPage.authoritativeNet')}
            </div>
          </div>

          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.allocatedDealer')}
            </div>
            <div className="beneficiary-field-value flex-align-center-gap-xs">
              <Building size={15} color="var(--color-slate-400)" />
              <span>{demand.dealerName || demand.dealer?.name || demand.dealer || t('checkout.summary.authorizedDealerFallback')}</span>
            </div>
          </div>

          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.regionalDepotUrc')}
            </div>
            <div className="beneficiary-field-value flex-align-center-gap-xs">
              <Store size={15} color="var(--color-slate-400)" />
              <span>{t('checkout.beneficiaryCard.depot')}: {demand.depotName || demand.depot?.name || demand.depot || (isHindi ? 'अधिकृत डिपो' : 'Authorized Depot')} • {t('checkout.beneficiaryCard.urc')}: {demand.urcName || demand.urc?.name || demand.urc || (isHindi ? 'अधिकृत यूआरसी' : 'Authorized URC')}</span>
            </div>
          </div>

          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.paymentMethod')}
            </div>
            <div className="beneficiary-field-value flex-align-center-gap-xs">
              <CreditCard size={15} color="var(--color-slate-400)" />
              <span>{demand.paymentMethod || (isDirectTransfer ? t('checkout.checkout.directTransferTitle') : t('checkout.checkout.onlinePaymentTitle'))}</span>
            </div>
          </div>

          <div className="beneficiary-field-box">
            <div className="beneficiary-field-label">
              {t('checkout.successPage.submissionDate')}
            </div>
            <div className="beneficiary-field-value">
              {(demand.createdAt ? new Date(demand.createdAt) : new Date()).toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons matching Section 15 */}
      <div className="success-actions-row">
        <Link
          to={`/demands/${encodeURIComponent(cleanDemandId)}`}
          className="btn-primary-action"
        >
          <span>{t('checkout.successPage.viewDemand')}</span>
          <ArrowRight size={18} />
        </Link>

        <Link
          to="/demands"
          className="btn-secondary-action"
        >
          <FileText size={18} color="#64748b" />
          <span>{t('checkout.successPage.goToMyDemands')}</span>
        </Link>

        <Link
          to="/products"
          className="btn-secondary-action"
        >
          <ShoppingBag size={18} />
          <span>{t('checkout.successPage.continueShopping')}</span>
        </Link>
      </div>
    </div>
  );
}
