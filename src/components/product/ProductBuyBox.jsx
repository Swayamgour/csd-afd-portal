import React from "react";
import { Link } from "react-router-dom";
import { Lock, ArrowRight, AlertCircle } from "lucide-react";
import PriceLock from "../PriceLock.jsx";
import { inr } from "../../data/utils.js";
import { useTranslation } from "../../i18n/index.js";

export function ProductBuyBox({
  p,
  id,
  isAuthenticated,
  isPendingApproval,
  color,
  setColor,
  checkoutErrors,
  availableStates,
  selectedState,
  handleStateChange,
  availableDealers,
  selectedDealerId,
  handleDealerChange,
  loadingDealers,
  currentDealer,
  setDealerModalOpen,
  availableDepots,
  selectedDepotId,
  handleDepotChange,
  loadingDepots,
  availableUrcs,
  selectedUrcId,
  handleUrcChange,
  loadingUrcs,
  currentUrc,
  setUrcModalOpen,
  loadingStatePrice,
  fetchingStatePrice,
  statePricing,
  checkingEligibility,
  handleCheckoutClick,
}) {
  const { t, locale, isHindi } = useTranslation();

  return (
    <div className="pdp-spec-form">
      {/* Color Dropdown (only when the server provides colours) */}
      {p?.colors?.length > 0 && (
        <div>
          <label className="form-label font-semibold pdp-form-label">
            {isHindi ? "रंग" : "Color"} <span className="pdp-req-star">*</span>
          </label>
          <select
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className={`select-input pdp-form-select ${checkoutErrors?.color ? "has-error" : ""}`}
          >
            <option value="">{isHindi ? "-- रंग चुनें --" : "-- Select Color --"}</option>
            {p.colors.map((cName) => (
              <option key={cName} value={cName}>
                {cName}
              </option>
            ))}
          </select>
          {checkoutErrors?.color && (
            <span className="micro text-danger pdp-error-text">
              {checkoutErrors.color}
            </span>
          )}
        </div>
      )}

      {/* State Dropdown + Dynamic Count */}
      <div>
        <div className="between pdp-form-label">
          <label className="form-label font-semibold pdp-form-label-inline">
            {isHindi ? "राज्य" : "State"} <span className="pdp-req-star">*</span>
          </label>
          <span className="badge pdp-count-badge">
            {isHindi ? "संख्या:" : "Count:"} {availableStates?.length || 0}
          </span>
        </div>
        <select
          value={selectedState || ""}
          onChange={(e) => handleStateChange(e.target.value)}
          className={`select-input pdp-form-select ${checkoutErrors?.state ? "has-error" : ""}`}
        >
          <option value="">{isHindi ? "-- राज्य चुनें --" : "-- Select State --"}</option>
          {(availableStates || []).map((st) => {
            const stName = st?.state || st;
            return (
              <option key={stName} value={stName}>
                {stName}
              </option>
            );
          })}
        </select>
        {checkoutErrors?.state && (
          <span className="micro text-danger pdp-error-text">
            {checkoutErrors.state}
          </span>
        )}
      </div>

      {/* Dealer Dropdown + View Dealer Button */}
      <div>
        <label className="form-label font-semibold pdp-form-label">
          {isHindi ? "डीलर" : "Dealer"} <span className="pdp-req-star">*</span>
        </label>
        <div className="pdp-input-action-row">
          <select
            value={selectedDealerId || ""}
            onChange={(e) => handleDealerChange(e.target.value)}
            disabled={!selectedState}
            className={`select-input pdp-form-select pdp-input-flex-1 ${checkoutErrors?.dealer ? "has-error" : ""}`}
          >
            <option value="">
              {!selectedState
                ? (isHindi ? "-- पहले राज्य चुनें --" : "-- Select State First --")
                : (isHindi ? "-- डीलर चुनें --" : "-- Select Dealer --")}
            </option>
            {(availableDealers || []).map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.city || d.state || ""})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setDealerModalOpen(true)}
            disabled={!currentDealer}
            className="btn-view-dealer"
          >
            {isHindi ? "डीलर देखें" : "View Dealer"}
          </button>
        </div>
        {selectedState &&
          !loadingDealers &&
          availableDealers?.length === 0 && (
            <p className="micro text-danger mt-1">
              {isHindi
                ? `${selectedState} में इस उत्पाद के लिए कोई अधिकृत डीलर उपलब्ध नहीं है।`
                : `No authorized dealer available for this product in ${selectedState}.`}
            </p>
          )}
        {checkoutErrors?.dealer && (
          <span className="micro text-danger pdp-error-text">
            {checkoutErrors.dealer}
          </span>
        )}
      </div>

      {/* Depot Dropdown */}
      <div>
        <label className="form-label font-semibold pdp-form-label">
          {isHindi ? "डिपो" : "Depot"} <span className="pdp-req-star">*</span>
        </label>
        <select
          value={selectedDepotId || ""}
          onChange={(e) => handleDepotChange(e.target.value)}
          disabled={!selectedState || !selectedDealerId}
          className={`select-input pdp-form-select ${checkoutErrors?.depot ? "has-error" : ""}`}
        >
          <option value="">
            {!selectedState
              ? (isHindi ? "-- पहले राज्य चुनें --" : "-- Select State First --")
              : !selectedDealerId
                ? (isHindi ? "-- पहले डीलर चुनें --" : "-- Select Dealer First --")
                : (isHindi ? "-- डिपो चुनें --" : "-- Select Depot --")}
          </option>
          {(availableDepots || []).map((dep) => (
            <option key={dep._id} value={dep._id}>
              {dep.name} ({dep.city || dep.state || ""})
            </option>
          ))}
        </select>
        {selectedDealerId &&
          !loadingDepots &&
          availableDepots?.length === 0 && (
            <p className="micro text-danger mt-1">
              {isHindi
                ? `${selectedState} में इस डीलर से कोई डिपो जुड़ा नहीं है।`
                : `No depot is linked to this dealer in ${selectedState}.`}
            </p>
          )}
        {checkoutErrors?.depot && (
          <span className="micro text-danger pdp-error-text">
            {checkoutErrors.depot}
          </span>
        )}
      </div>

      {/* URC Dropdown + View URC Button */}
      <div>
        <label className="form-label font-semibold pdp-form-label">
          {isHindi ? "यूआरसी (URC)" : "URC"} <span className="pdp-req-star">*</span>
        </label>
        <div className="pdp-input-action-row">
          <select
            value={selectedUrcId || ""}
            onChange={(e) => handleUrcChange(e.target.value)}
            disabled={!selectedDepotId}
            className={`select-input pdp-form-select pdp-input-flex-1 ${checkoutErrors?.urc ? "has-error" : ""}`}
          >
            <option value="">
              {!selectedDepotId
                ? (isHindi ? "-- पहले डिपो चुनें --" : "-- Select Depot First --")
                : (isHindi ? "-- यूआरसी चुनें --" : "-- Select URC --")}
            </option>
            {(availableUrcs || []).map((u) => (
              <option key={u._id} value={u._id}>
                {u.name} {u.city ? `(${u.city})` : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setUrcModalOpen(true)}
            disabled={!currentUrc}
            className="btn-view-urc"
          >
            {isHindi ? "यूआरसी देखें" : "View URC"}
          </button>
        </div>
        {selectedDepotId && !loadingUrcs && availableUrcs?.length === 0 && (
          <p className="micro text-danger mt-1">
            {isHindi ? "चयनित डिपो के लिए कोई यूआरसी उपलब्ध नहीं है।" : "No URC available for the selected depot."}
          </p>
        )}
        {checkoutErrors?.urc && (
          <span className="micro text-danger pdp-error-text">
            {checkoutErrors.urc}
          </span>
        )}
      </div>

      {/* State-wise Concessional Price Display matching Official CSD Price List */}
      {!isAuthenticated ? (
        <PriceLock block />
      ) : (
        <div className="pdp-price-box pdp-rate-sheet-box">
          <div className="between align-center mb-1">
            <span className="small font-bold pdp-rate-customer-label">
              {selectedState
                ? (isHindi ? `राज्य मूल्य (${selectedState}):` : `State Price (${selectedState}):`)
                : (isHindi ? "राज्य मूल्य:" : "State Price:")}
            </span>
            <div className="h3 font-bold text-brand pdp-price-amount">
              {!selectedState ? (
                <span className="micro text-muted font-regular">
                  {isHindi ? "मूल्य देखने के लिए राज्य चुनें" : "Select State to view price"}
                </span>
              ) : loadingStatePrice || fetchingStatePrice ? (
                <span className="micro text-muted font-regular">
                  {isHindi ? "मूल्य लोड हो रहा है..." : "Loading price..."}
                </span>
              ) : statePricing ? (
                inr(statePricing.unitPrice || statePricing.totalAmount)
              ) : (
                <span className="micro text-danger font-regular">
                  {isHindi ? "राज्य मूल्य उपलब्ध नहीं है" : "State price not available"}
                </span>
              )}
            </div>
          </div>

          {checkoutErrors?.price && (
            <p className="micro text-danger mb-2">{checkoutErrors.price}</p>
          )}

          {selectedState && statePricing ? (
            <div className="csd-official-rate-sheet pdp-official-breakdown">
              <div className="pdp-breakdown-title">
                📋 {isHindi ? "आधिकारिक सीएसडी दर विवरण" : "Official CSD Rate Breakdown"} (INDEX NO:{" "}
                {p.indexNo || p.sku})
              </div>
              <div className="between py-1 pdp-breakdown-row">
                <span className="muted">
                  {isHindi ? "मूल मूल्य (डीलर मार्जिन सहित):" : "Basic Price (incl. Dealer Margin):"}
                </span>
                <span>
                  ₹{" "}
                  {Number(statePricing.basicPrice || 0).toLocaleString(locale)}
                </span>
              </div>
              {Number(statePricing.taxAmount || 0) > 0 && (
                <div className="between py-1 pdp-breakdown-row">
                  <span className="muted">
                    {isHindi ? "रियायती कर (GST / वैधानिक):" : "Concessional Taxes (GST / Statutory):"}
                  </span>
                  <span>
                    + ₹{" "}
                    {Number(statePricing.taxAmount).toLocaleString(locale)}
                  </span>
                </div>
              )}
              {Number(statePricing.csdProfitAmount || 0) > 0 && (
                <div className="between py-1 pdp-breakdown-row">
                  <span className="muted">{isHindi ? "सीएसडी लाभ मार्जिन:" : "CSD Profit Margin:"}</span>
                  <span>
                    + ₹{" "}
                    {Number(statePricing.csdProfitAmount).toLocaleString(locale)}
                  </span>
                </div>
              )}
              {Number(statePricing.tcsAmount || 0) > 0 && (
                <div className="between py-1 pdp-breakdown-row">
                  <span className="muted">{isHindi ? "टीसीएस (यदि लागू हो):" : "TCS (if applicable):"}</span>
                  <span>
                    + ₹ {Number(statePricing.tcsAmount).toLocaleString(locale)}
                  </span>
                </div>
              )}
              <div className="micro muted mt-1 pt-1 pdp-dealer-ref-note">
                {isHindi ? "राज्य:" : "State:"} {selectedState} | {isHindi ? "स्रोत:" : "Source:"}{" "}
                {statePricing.priceSource || "STATE"}
              </div>
            </div>
          ) : !selectedState ? (
            <div className="micro muted pdp-price-subtext">
              {isHindi
                ? "राज्य-वार रियायती सीएसडी एक्स-शोरूम मूल्य देखने के लिए कृपया राज्य चुनें।"
                : "Please select a State to view state-wise concessional CSD ex-showroom price."}
            </div>
          ) : (
            <div className="micro text-danger pdp-price-subtext">
              {isHindi
                ? `${selectedState} में इस उत्पाद का राज्य मूल्य उपलब्ध नहीं है।`
                : `State price is not available for this product in ${selectedState}.`}
            </div>
          )}
        </div>
      )}

      {/* Login Required Notice */}
      {!isAuthenticated && (
        <div className="pdp-login-notice">
          <div className="pdp-notice-inner">
            <div className="pdp-notice-text-wrap">
              <Lock size={16} className="pdp-notice-icon" />
              <span>
                <strong>{isHindi ? "लॉगिन आवश्यक:" : "Login Required:"}</strong>{' '}
                {isHindi ? "चेकआउट खोलने और मांग दर्ज करने के लिए कृपया लॉगिन करें।" : "Please log in to unlock checkout and generate demand."}
              </span>
            </div>
            <Link
              to={`/login?redirect=${encodeURIComponent(`/products/${id}`)}`}
              className="pdp-notice-login-link"
            >
              {isHindi ? "अभी लॉगिन करें" : "Login Now"} <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      )}

      {/* Pending Approval Notice */}
      {isAuthenticated && isPendingApproval && (
        <div className="pdp-pending-notice">
          <div className="pdp-pending-title">
            <AlertCircle size={16} /> {isHindi ? "खाता व्यवस्थापक अनुमोदन के लिए लंबित" : "Account Pending Admin Approval"}
          </div>
          {isHindi
            ? "आपका खाता व्यवस्थापक अनुमोदन के लिए लंबित है। आप उत्पाद देख सकते हैं, लेकिन मांग सृजन व्यवस्थापक द्वारा खाता स्वीकृत होने के बाद उपलब्ध होगा।"
            : "Your account is pending admin approval. You can view products, but demand generation will be available after your account is approved by the administrator."}
        </div>
      )}

      {/* Official CHECKOUT CTA */}
      <button
        type="button"
        onClick={handleCheckoutClick}
        disabled={!isAuthenticated || checkingEligibility || isPendingApproval}
        className={`btn-checkout-cta ${!isAuthenticated || isPendingApproval ? "btn-checkout-disabled" : ""}`}
        title={
          !isAuthenticated
            ? (isHindi ? "चेकआउट करने के लिए कृपया लॉगिन करें" : "Please login to proceed with checkout")
            : isPendingApproval
              ? (isHindi ? "आपका खाता अनुमोदन के लिए लंबित है।" : "Your account is pending admin approval. Demand generation will be available after your account is approved by the administrator.")
              : undefined
        }
      >
        {!isAuthenticated ? (
          <span className="btn-checkout-content">
            <Lock size={16} /> {isHindi ? "चेकआउट के लिए लॉगिन करें" : "LOGIN TO CHECKOUT"}
          </span>
        ) : isPendingApproval ? (
          (isHindi ? "मांग सृजन अक्षम (अनुमोदन लंबित)" : "DEMAND GENERATION DISABLED (APPROVAL PENDING)")
        ) : checkingEligibility ? (
          (isHindi ? "पात्रता जांची जा रही है..." : "VERIFYING ELIGIBILITY...")
        ) : (
          t('public.catalog.addToCart')
        )}
      </button>
    </div>
  );
}

export default ProductBuyBox;
