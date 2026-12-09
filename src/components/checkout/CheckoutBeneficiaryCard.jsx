import React from 'react';
import { Link } from 'react-router-dom';
import { User, Lock } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export function CheckoutBeneficiaryCard({ product, beneficiary }) {
  const { t } = useTranslation();
  const selectedState = product?.selectedState || product?.state || beneficiary.priceZone;

  return (
    <div className="checkout-card">
      <div className="checkout-card-header">
        <div className="checkout-card-title">
          <User size={20} color="#1e4fd8" />
          <span>{t('checkout.beneficiaryCard.title')}</span>
        </div>
        <span className="checkout-spec-pill">
          <Lock size={12} /> {t('checkout.beneficiaryCard.readOnlyBadge')}
        </span>
      </div>

      <p className="csd-form-helper-text helper-text-mb-md">
        {t('checkout.beneficiaryCard.helper')}
      </p>

      {/* 2-Column Grid matching Fig. 14 */}
      <div className="beneficiary-read-only-grid">
        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.state')} <span className="doc-upload-required-star">*</span>
          </div>
          <div className="beneficiary-field-value">
            {selectedState}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.depot')} <span className="doc-upload-required-star">*</span>
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.depot}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.urc')} <span className="doc-upload-required-star">*</span>
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.urc}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.email')} <span className="doc-upload-required-star">*</span>
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.email}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.username')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.username}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.beneficiaryName')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.name}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.groceryCardNo')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.groceryCardNumber}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.chipNo')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.chipNumber}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.mobileNo')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.phone}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.employmentStatus')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.employmentStatus}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.organization')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.organization}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.dob')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.dateOfBirth}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.enrollmentDate')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.dateOfEnrollment}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.retirementDate')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.dateOfRetirement}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.entitlementCategory')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.entitlementCategory}
          </div>
        </div>

        <div className="beneficiary-field-box">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.ppoNo')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.ppoNumber}
          </div>
        </div>

        <div className="beneficiary-field-box beneficiary-field-full">
          <div className="beneficiary-field-label">
            {t('checkout.beneficiaryCard.panNo')}
          </div>
          <div className="beneficiary-field-value">
            {beneficiary.panNumber}
          </div>
        </div>
      </div>

      <div className="profile-correction-link-box">
        <Link to="/beneficiary/profile" className="checkout-breadcrumb-link">
          {t('checkout.beneficiaryCard.correctionLink')}
        </Link>
      </div>
    </div>
  );
}

export default CheckoutBeneficiaryCard;
