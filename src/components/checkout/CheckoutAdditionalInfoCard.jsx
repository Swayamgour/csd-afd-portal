import React from 'react';
import { FileText, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { DocumentUpload } from '../common/DocumentUpload.jsx';
import { useTranslation } from '../../i18n/index.js';

export function CheckoutAdditionalInfoCard({
  prevPurchase,
  setPrevPurchase,
  prevPurchaseDate,
  setPrevPurchaseDate,
  payLevel,
  setPayLevel,
  payLevels,
  addressLine,
  setAddressLine,
  townCity,
  setTownCity,
  pincode,
  setPincode,
  billingState,
  setBillingState,
  statesList,
  country,
  canteenCardFile,
  setCanteenCardFile,
  panCopyFile,
  setPanCopyFile,
  availabilityCertFile,
  setAvailabilityCertFile,
  dealerPriceInput,
  setDealerPriceInput,
  handleMatchPrice,
  isPriceMatched,
  netPrice,
  enteredDealerPrice,
  ppoDocFile,
  setPpoDocFile,
  pensionSlipFile,
  setPensionSlipFile,
  hasLoan,
  setHasLoan,
  loanAmount,
  setLoanAmount,
  loanSanctionFile,
  setLoanSanctionFile,
  setPaymentMode,
  formErrors,
}) {
  const { t, locale } = useTranslation();

  return (
    <div className="checkout-card">
      <div className="checkout-card-header">
        <div className="checkout-card-title">
          <FileText size={20} color="#d97706" />
          <span>{t('checkout.additionalInfo.title')}</span>
        </div>
        <p className="csd-form-helper-text">
          {t('checkout.additionalInfo.helper')}
        </p>
      </div>

      <div className="checkout-form-stack">
        {/* Previous Purchase Question (Fig. 15 & 18) */}
        <div className="dealer-price-validation-box">
          <label className="csd-form-label">
            {t('checkout.additionalInfo.prevPurchaseQ')} <span className="doc-upload-required-star">*</span>
          </label>
          <div className="checkout-radio-card-group">
            <label className={`checkout-radio-card ${prevPurchase === 'Yes' ? 'active' : ''}`}>
              <input
                type="radio"
                name="prevPurchase"
                value="Yes"
                checked={prevPurchase === 'Yes'}
                onChange={() => setPrevPurchase('Yes')}
              />
              <span className="checkout-radio-card-title">{t('common.yes')}</span>
            </label>
            <label className={`checkout-radio-card ${prevPurchase === 'No' ? 'active' : ''}`}>
              <input
                type="radio"
                name="prevPurchase"
                value="No"
                checked={prevPurchase === 'No'}
                onChange={() => setPrevPurchase('No')}
              />
              <span className="checkout-radio-card-title">{t('common.no')}</span>
            </label>
          </div>

          {prevPurchase === 'Yes' && (
            <div className="previous-purchase-date-box">
              <label className="csd-form-label">
                {t('checkout.additionalInfo.prevPurchaseDate')} <span className="doc-upload-required-star">*</span>
              </label>
              <input
                type="date"
                className={`csd-form-input ${formErrors?.prevPurchaseDate ? 'has-error' : ''}`}
                value={prevPurchaseDate}
                onChange={(e) => setPrevPurchaseDate(e.target.value)}
                required={prevPurchase === 'Yes'}
              />
              <p className="csd-form-helper-text">
                {t('checkout.additionalInfo.prevPurchaseNotice')}
              </p>
              {formErrors?.prevPurchaseDate && (
                <span className="csd-form-error-text">
                  <AlertCircle size={14} /> {formErrors.prevPurchaseDate}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pay Level (Fig. 15) */}
        <div className="csd-form-group">
          <label className="csd-form-label">
            {t('checkout.additionalInfo.payLevel')} <span className="doc-upload-required-star">*</span>
          </label>
          <select
            value={payLevel}
            onChange={(e) => setPayLevel(e.target.value)}
            className="csd-form-select"
          >
            {(payLevels || []).map((pl) => (
              <option key={pl.value} value={pl.value}>
                {pl.label}
              </option>
            ))}
          </select>
        </div>

        {/* Registration Address (Fig. 15) */}
        <div className="csd-form-group">
          <label className="csd-form-label">
            {t('checkout.additionalInfo.regAddress')} <span className="doc-upload-required-star">*</span>
          </label>
          <input
            type="text"
            className={`csd-form-input ${formErrors?.addressLine ? 'has-error' : ''}`}
            placeholder={t('checkout.additionalInfo.regAddressPlaceholder')}
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            required
          />
          {formErrors?.addressLine && (
            <span className="csd-form-error-text">
              <AlertCircle size={14} /> {formErrors.addressLine}
            </span>
          )}
        </div>

        {/* Town/City, Pincode, Billing State, Country */}
        <div className="checkout-form-row-2">
          <div className="csd-form-group">
            <label className="csd-form-label">
              {t('checkout.additionalInfo.townCity')} <span className="doc-upload-required-star">*</span>
            </label>
            <input
              type="text"
              className={`csd-form-input ${formErrors?.townCity ? 'has-error' : ''}`}
              placeholder={t('checkout.additionalInfo.townCityPlaceholder')}
              value={townCity}
              onChange={(e) => setTownCity(e.target.value)}
              required
            />
          </div>

          <div className="csd-form-group">
            <label className="csd-form-label">
              {t('checkout.additionalInfo.pincode')} <span className="doc-upload-required-star">*</span>
            </label>
            <input
              type="text"
              maxLength={6}
              className={`csd-form-input ${formErrors?.pincode ? 'has-error' : ''}`}
              placeholder="e.g. 110010"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              required
            />
          </div>

          <div className="csd-form-group">
            <label className="csd-form-label">
              {t('checkout.additionalInfo.billingState')} <span className="doc-upload-required-star">*</span>
            </label>
            <select
              value={billingState}
              onChange={(e) => setBillingState(e.target.value)}
              className={`csd-form-select ${formErrors?.billingState ? 'has-error' : ''}`}
            >
              {(statesList || []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="csd-form-group">
            <label className="csd-form-label">
              {t('checkout.additionalInfo.country')} <span className="doc-upload-required-star">*</span>
            </label>
            <input
              type="text"
              value={country}
              disabled
              className="csd-form-input bg-slate-muted"
            />
          </div>
        </div>

        {/* Mandatory Document Uploads */}
        <div className="checkout-docs-section">
          <h4 className="checkout-docs-title">
            {t('checkout.additionalInfo.docsTitle')}
          </h4>

          <DocumentUpload
            label={t('checkout.additionalInfo.canteenCard')}
            required
            file={canteenCardFile}
            onFileSelect={setCanteenCardFile}
            onFileRemove={() => setCanteenCardFile(null)}
            error={formErrors?.canteenCard}
            helperText={t('checkout.additionalInfo.canteenCardHelper')}
          />

          <DocumentUpload
            label={t('checkout.additionalInfo.panCopy')}
            required
            file={panCopyFile}
            onFileSelect={setPanCopyFile}
            onFileRemove={() => setPanCopyFile(null)}
            error={formErrors?.panCopy}
            helperText={t('checkout.additionalInfo.panCopyHelper')}
          />

          <DocumentUpload
            label={t('checkout.additionalInfo.availabilityCert')}
            required
            file={availabilityCertFile}
            onFileSelect={setAvailabilityCertFile}
            onFileRemove={() => setAvailabilityCertFile(null)}
            error={formErrors?.availabilityCert}
            helperText={t('checkout.additionalInfo.availabilityCertHelper')}
          />

          {/* Dealer Price Mentioned in Availability Certificate */}
          <div className="dealer-price-validation-box">
            <div className="dealer-price-header-row">
              <label className="csd-form-label label-clean-bold">
                {t('checkout.additionalInfo.dealerPriceLabel')} <span className="doc-upload-required-star">*</span>
              </label>
              <button
                type="button"
                onClick={handleMatchPrice}
                className="btn-autofill-price"
                title={t('checkout.additionalInfo.autoFillTitle')}
              >
                <Sparkles size={13} aria-hidden />
                <span>{t('checkout.additionalInfo.autoFillBtn', { amount: `₹ ${Number(netPrice || 0).toLocaleString(locale)}` })}</span>
              </button>
            </div>

            <div className={`dealer-price-input-wrapper ${isPriceMatched ? 'is-matched' : 'is-mismatched'}`}>
              <span className="dealer-price-currency-tag">₹</span>
              <input
                type="number"
                className="dealer-price-field"
                value={dealerPriceInput}
                onChange={(e) => setDealerPriceInput(e.target.value)}
                placeholder={t('checkout.additionalInfo.dealerPricePlaceholder')}
                required
              />
              {isPriceMatched && (
                <span className="dealer-price-matched-indicator">
                  <CheckCircle2 size={16} />
                  <span>{t('checkout.additionalInfo.matchedWithNet')}</span>
                </span>
              )}
            </div>

            {!isPriceMatched && (
              <div className="price-mismatch-alert-banner">
                <AlertCircle size={16} flexShrink={0} />
                <span>
                  <strong>{t('checkout.additionalInfo.priceMismatchStrong')}</strong>{' '}
                  {t('checkout.additionalInfo.priceMismatchDetail', {
                    net: `₹${Number(netPrice || 0).toLocaleString(locale)}`,
                    dealer: `₹${Number(enteredDealerPrice || 0).toLocaleString(locale)}`,
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Optional for ESM / Pensioners */}
          <div className="checkout-form-row-2">
            <DocumentUpload
              label={t('checkout.additionalInfo.ppoLabel')}
              file={ppoDocFile}
              onFileSelect={setPpoDocFile}
              onFileRemove={() => setPpoDocFile(null)}
              helperText={t('checkout.additionalInfo.esmHelper')}
            />

            <DocumentUpload
              label={t('checkout.additionalInfo.pensionSlipLabel')}
              file={pensionSlipFile}
              onFileSelect={setPensionSlipFile}
              onFileRemove={() => setPensionSlipFile(null)}
              helperText={t('checkout.additionalInfo.esmHelper')}
            />
          </div>
        </div>

        {/* Loan Section */}
        <div className="dealer-price-validation-box">
          <label className="csd-form-label">
            {t('checkout.additionalInfo.hasLoanQ')} <span className="doc-upload-required-star">*</span>
          </label>
          <div className="checkout-radio-card-group">
            <label className={`checkout-radio-card ${hasLoan === 'Yes' ? 'active' : ''}`}>
              <input
                type="radio"
                name="hasLoan"
                value="Yes"
                checked={hasLoan === 'Yes'}
                onChange={() => {
                  setHasLoan('Yes');
                  setPaymentMode('DIRECT_BANK_TRANSFER');
                }}
              />
              <span className="checkout-radio-card-title">{t('common.yes')}</span>
            </label>
            <label className={`checkout-radio-card ${hasLoan === 'No' ? 'active' : ''}`}>
              <input
                type="radio"
                name="hasLoan"
                value="No"
                checked={hasLoan === 'No'}
                onChange={() => setHasLoan('No')}
              />
              <span className="checkout-radio-card-title">{t('common.no')}</span>
            </label>
          </div>

          {hasLoan === 'Yes' && (
            <div className="previous-purchase-date-box">
              <div className="csd-form-group">
                <label className="csd-form-label">
                  {t('checkout.additionalInfo.loanAmount')} <span className="doc-upload-required-star">*</span>
                </label>
                <input
                  type="number"
                  className={`csd-form-input ${formErrors?.loanAmount ? 'has-error' : ''}`}
                  placeholder="e.g. 500000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  required={hasLoan === 'Yes'}
                />
                {formErrors?.loanAmount && (
                  <span className="csd-form-error-text">
                    <AlertCircle size={14} /> {formErrors.loanAmount}
                  </span>
                )}
              </div>

              <DocumentUpload
                label={t('checkout.additionalInfo.loanSanctionLetter')}
                required
                file={loanSanctionFile}
                onFileSelect={setLoanSanctionFile}
                onFileRemove={() => setLoanSanctionFile(null)}
                error={formErrors?.loanSanction}
                helperText={t('checkout.additionalInfo.loanSanctionHelper')}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CheckoutAdditionalInfoCard;
