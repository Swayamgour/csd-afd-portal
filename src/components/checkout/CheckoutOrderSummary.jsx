import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { TAX_CLASS_TABLE, taxClassNo } from '../../config/taxClass.js';
import { useTranslation } from '../../i18n/index.js';

const inr = (n, locale = 'en-IN') => `₹ ${Number(n || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function CheckoutOrderSummary({
  product,
  dealerInfo,
  isCsdRateList,
  subtotal,
  additionalCost,
  cess,
  incidentalCharges,
  tcsVal,
  netPrice,
  isPriceMatched,
  submitting,
  isPendingApproval,
}) {
  const { t, locale, isHindi } = useTranslation();
  const rates = TAX_CLASS_TABLE[taxClassNo(product?.taxClass)];
  const gstPct = rates ? rates.csdGstPct : 0;
  const gstHalf = gstPct / 2;
  const incPct = rates ? rates.incidentalPct : 0;

  return (
    <div className="checkout-summary-sticky">
      <div className="checkout-card">
        <div className="demand-summary-header">
          <h3 className="demand-summary-title">{t('checkout.checkout.yourDemand')}</h3>
        </div>

        {/* Product Info */}
        <div className="demand-product-info-box">
          <div className="demand-summary-product-name">
            {product?.productName}
          </div>
          <div className="checkout-spec-pill-group">
            <span className="checkout-spec-pill">{product?.sku}</span>
            <span className="checkout-spec-pill badge-green-pill">
              {product?.taxClass || (isHindi ? 'कर वर्ग: निर्धारित नहीं' : 'Tax Class: not set')}
            </span>
          </div>
        </div>

        {/* Color & Dealer Specification */}
        <div className="demand-summary-dealer-box">
          <div className="demand-summary-meta-line">
            {t('checkout.successPage.colorLabel')}: <strong>{product?.selectedColor || 'GRANITE GREY'}</strong>
          </div>
          <div className="demand-summary-meta-line">
            {t('checkout.summary.allocatedDealer')}: <strong>{dealerInfo?.name || t('checkout.summary.authorizedDealerFallback')}</strong>
          </div>
          <div className="demand-summary-meta-line">
            {isHindi ? 'डीलर पता:' : 'Dealer Address:'} <span className="text-muted">{dealerInfo?.address}</span>
          </div>
          <div className="checkout-form-row-2 row-mt-xs">
            <div className="demand-summary-meta-line">
              {t('checkout.beneficiaryCard.depot')}: <strong>{product?.selectedDepot}</strong>
            </div>
            <div className="demand-summary-meta-line">
              {t('checkout.beneficiaryCard.urc')}: <strong>{product?.selectedUrc}</strong>
            </div>
          </div>
        </div>

        {/* Breakdown Table matching Fig. 12 & Official CSD Rate Sheet */}
        <table className="demand-summary-calc-table">
          <tbody>
            {isCsdRateList ? (
              <>
                <tr>
                  <td>{product?.salePriceUsed === false ? t('checkout.summary.priceDealer') : t('checkout.summary.priceRateList')}</td>
                  <td className="font-semibold">{inr(subtotal, locale)}</td>
                </tr>
                <tr>
                  <td>CGST @ {gstHalf}%</td>
                  <td>{inr(additionalCost, locale)}</td>
                </tr>
                <tr>
                  <td>SGST @ {gstHalf}%</td>
                  <td>{inr(cess, locale)}</td>
                </tr>
                <tr>
                  <td>{t('checkout.summary.incidentalCharges')} @ {incPct}%</td>
                  <td>{inr(incidentalCharges, locale)}</td>
                </tr>
                <tr>
                  <td>TCS @ 1% {tcsVal > 0 ? '' : (isHindi ? '(लागू नहीं - ₹10 लाख से कम)' : '(not applicable - total below ₹10 Lakh)')}</td>
                  <td>{inr(tcsVal, locale)}</td>
                </tr>
              </>
            ) : (
              <>
                <tr>
                  <td>{t('checkout.summary.priceRateList')}</td>
                  <td>₹ {Number(subtotal || 0).toLocaleString(locale)}</td>
                </tr>
                <tr>
                  <td>{t('checkout.summary.additionalCost')} (14%)</td>
                  <td>₹ {Number(additionalCost || 0).toLocaleString(locale)}</td>
                </tr>
                <tr>
                  <td>{t('checkout.summary.cess')} (17%)</td>
                  <td>₹ {Number(cess || 0).toLocaleString(locale)}</td>
                </tr>
                <tr>
                  <td>{t('checkout.summary.incidentalCharges')} (0.5%)</td>
                  <td>₹ {Number(incidentalCharges || 0).toLocaleString(locale)}</td>
                </tr>
              </>
            )}
            <tr className="demand-summary-net-row">
              <td>
                <div>{t('checkout.checkout.netPriceToPay')}</div>
                <small className="summary-detail-sub">{t('checkout.checkout.inclusiveTaxes')}</small>
              </td>
              <td className="demand-summary-net-price">
                {inr(netPrice, locale)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={!isPriceMatched || submitting || isPendingApproval}
          className={`btn-submit-demand ${isPendingApproval ? 'btn-disabled-login' : ''}`}
          title={
            isPendingApproval
              ? t('checkout.checkout.approvalPendingWarn')
              : undefined
          }
        >
          {submitting
            ? t('checkout.checkout.generatingDemand')
            : isPendingApproval
            ? t('checkout.checkout.approvalPendingBtn')
            : t('checkout.checkout.submitDemandBtn')}
        </button>

        <div className="text-center mt-2">
          <span
            className="checkout-spec-pill badge-green-pill"
            style={{ display: 'inline-flex', padding: '4px 10px', fontSize: '11px', fontWeight: 600 }}
          >
            {t('checkout.checkout.noPaymentRequiredBadge')}
          </span>
        </div>

        {isPendingApproval && (
          <p className="csd-form-error-text error-text-center mt-2">
            {t('checkout.checkout.approvalPendingWarn')}
          </p>
        )}

        {!isPriceMatched && !isPendingApproval && (
          <p className="csd-form-error-text error-text-center">
            {t('checkout.checkout.matchPriceWarn')}
          </p>
        )}
      </div>

      {/* Statutory Security Seal */}
      <div className="csd-alert-banner info">
        <ShieldCheck size={20} color="var(--color-success)" flexShrink={0} />
        <span className="text-xs-clean">
          {t('checkout.checkout.statutorySeal')}
        </span>
      </div>
    </div>
  );
}

export default CheckoutOrderSummary;
