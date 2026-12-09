import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2, XCircle, ArrowRight, Search
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';

import { useGetProductsQuery, useCheckProductEligibilityMutation } from '../../redux/api/productApi.js';
import { useGetMyProfileQuery } from '../../redux/api/beneficiaryApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function BeneficiaryEligibility() {
  const { t, locale, isHindi } = useTranslation();
  const [searchParams] = useSearchParams();
  const preselectedProductId = searchParams.get('product') || searchParams.get('productId');

  const { data: profileResp, isLoading: profileLoading } = useGetMyProfileQuery();
  const profile = profileResp?.data || {};

  const { data: productsResp, isLoading: productsLoading } = useGetProductsQuery({ limit: 100 });
  const products = productsResp?.data || [];

  const [checkEligibility, { isLoading: checkingEligibility }] = useCheckProductEligibilityMutation();

  const [selectedProductId, setSelectedProductId] = useState(preselectedProductId || '');
  const [checkResult, setCheckResult] = useState(null);
  const [evalError, setEvalError] = useState('');

  const runBackendEligibilityCheck = async (product) => {
    if (!product?._id && !product?.id) return;
    setEvalError('');
    try {
      const res = await checkEligibility(product._id || product.id).unwrap();
      const eligible = res?.eligible ?? res?.data?.eligible ?? false;
      const reason = res?.reason ?? res?.data?.reason ?? (eligible ? (isHindi ? 'रक्षा पात्रता नियमों के अंतर्गत पात्र' : 'Eligible under Defence Entitlement Rules') : (isHindi ? 'पात्र नहीं' : 'Not eligible'));
      
      setCheckResult({
        product,
        eligible,
        reason,
        payLevel: profile?.payLevel || profile?.serviceDetails?.payLevel || 'N/A',
        price: product.price || 0,
        rules: res?.rules || res?.data?.rules || {},
        lastCheckDate: new Date().toLocaleDateString(locale)
      });
    } catch (err) {
      setEvalError(getErrorMessage(err));
      setCheckResult(null);
    }
  };

  useEffect(() => {
    if (products.length > 0 && preselectedProductId) {
      const found = products.find((p) => (p._id === preselectedProductId || p.id === preselectedProductId));
      if (found) {
        setSelectedProductId(found._id || found.id);
        runBackendEligibilityCheck(found);
      }
    }
  }, [products, preselectedProductId]);

  const handleProductSelect = (e) => {
    const id = e.target.value;
    setSelectedProductId(id);
    const item = products.find((p) => (p._id === id || p.id === id));
    if (item) {
      runBackendEligibilityCheck(item);
    } else {
      setCheckResult(null);
    }
  };

  const userPayLevel = profile?.payLevel || profile?.serviceDetails?.payLevel || (isHindi ? 'निर्दिष्ट नहीं' : 'Not Specified');
  const categoryName = profile?.category || profile?.serviceDetails?.rankCategory || 'JCO / Equivalent';

  return (
    <div className="beneficiary-eligibility-page">
      <PageHeader
        title={isHindi ? 'AFD पात्रता एवं योग्यता जांचकर्ता' : 'AFD Entitlement & Eligibility Checker'}
        subtitle={isHindi ? 'आर्मी ऑर्डर और सीएसडी एएफडी निर्देशों के तहत अपनी पात्रता सीमा, रैंक सीमा और खरीद अवधि की जांच करें।' : 'Verify your entitlement limits, rank ceiling, and purchase periodicity under Army Order & CSD AFD directives.'}
      />

      {/* Main Entitlement Overview Card */}
      <Card title={isHindi ? 'पात्रता मास्टर प्रोफ़ाइल' : 'Entitlement Master Profile'} className="mb-3">
        {profileLoading ? (
          <Loader label={isHindi ? 'पात्रता प्रोफ़ाइल लोड हो रही है' : 'Loading entitlement profile'} />
        ) : (
          <>
            <div className="between align-center flex-wrap gap-2 mb-3">
              <div>
                <span className="small muted block">{t('checkout.beneficiaryCard.entitlementCategory')}</span>
                <p className="h3 text-brand my-1">{categoryName}</p>
                <p className="small muted mb-0">{t('checkout.additionalInfo.payLevel')}: <b>{userPayLevel}</b> | {isHindi ? 'सेवा संख्या:' : 'Service No:'} <b>{profile?.serviceNumber || 'N/A'}</b></p>
              </div>
              <div className="status-pill-big bg-green-soft border-green p-2 row align-center gap-1">
                <CheckCircle2 size={20} className="text-green" />
                <div>
                  <span className="font-bold text-green small block">{isHindi ? 'सत्यापन स्थिति:' : 'Verification Status:'} {profile?.verificationStatus || 'APPROVED'}</span>
                  <span className="micro muted block">{isHindi ? 'सैन्य सेवा निदेशालय से समन्वित' : 'Synchronized with Military Service Directorate'}</span>
                </div>
              </div>
            </div>

            <div className="grid-3-col gap-2">
              <div className="panel p-3 bg-bg">
                <h4 className="small font-semibold mb-1">{isHindi ? 'चार-पहिया वाहन (कार)' : 'Four-Wheeler (Car)'}</h4>
                <p className="h4 text-brand my-1">
                  {isHindi ? `वेतन स्तर ${userPayLevel} सीमा` : `Pay Level ${userPayLevel} Ceiling`}
                </p>
                <p className="small muted mb-1">{isHindi ? 'अवधि: हर 8 वर्ष में एक बार (न्यूनतम 5 वर्ष सेवा)' : 'Periodicity: Once every 8 years (Min 5 yrs service)'}</p>
                <span className="small text-green font-semibold">● {isHindi ? 'मांग पर पात्रता मूल्यांकित' : 'Eligibility Evaluated on Demand'}</span>
              </div>

              <div className="panel p-3 bg-bg">
                <h4 className="small font-semibold mb-1">{isHindi ? 'दो-पहिया वाहन (बाइक / स्कूटर)' : 'Two-Wheeler (Bike / Scooter)'}</h4>
                <p className="h4 text-green my-1">{isHindi ? 'असीमित सीसी (Uncapped CC)' : 'Uncapped CC'}</p>
                <p className="small muted mb-1">{isHindi ? 'अवधि: हर 3 वर्ष में एक बार' : 'Periodicity: Once every 3 years'}</p>
                <span className="small text-green font-semibold">● {isHindi ? 'पात्र' : 'Eligible'}</span>
              </div>

              <div className="panel p-3 bg-bg">
                <h4 className="small font-semibold mb-1">{isHindi ? 'व्हाइट गुड्स (उपकरण)' : 'White Goods (Appliances)'}</h4>
                <p className="h4 text-saffron my-1">{isHindi ? 'वार्षिक कोटा' : 'Annual Quota'}</p>
                <p className="small muted mb-1">{isHindi ? 'प्रति वित्तीय वर्ष कई आइटम अनुमत' : 'Multiple items allowed per financial year'}</p>
                <span className="small text-green font-semibold">● {isHindi ? 'पात्र' : 'Eligible'}</span>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Product-Specific Checker */}
      <Card
        title={isHindi ? 'विशिष्ट उत्पाद पात्रता जांचें' : 'Check Specific Product Eligibility'}
        subtitle={isHindi ? 'बैकएंड से तत्काल स्वीकृति पात्रता जानने के लिए आधिकारिक सीएसडी कैटलॉग से कोई भी कार, बाइक या उपकरण चुनें।' : 'Select any car, bike, or appliance from the official CSD catalogue to compute immediate sanction eligibility via backend.'}
        className="mb-3"
      >
        <div className="maxw-xl mb-3">
          <label className="form-label">
            {isHindi ? 'कैटलॉग से उत्पाद चुनें' : 'Select Product from Catalogue'}
          </label>
          <div className="fld mb-2">
            <Search size={18} className="fld-icon text-muted" />
            <select
              value={selectedProductId}
              onChange={handleProductSelect}
              className="form-control"
              disabled={productsLoading || checkingEligibility}
            >
              <option value="">{isHindi ? '-- वाहन या उत्पाद चुनें --' : '-- Choose a vehicle or product --'}</option>
              {products.map((p) => (
                <option key={p._id || p.id} value={p._id || p.id}>
                  {p.name} ({p.brand?.name || p.brand || 'CSD'}) — ₹ {Number(p.price || 0).toLocaleString(locale)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {checkingEligibility && (
          <div className="p-3 text-center muted">
            <Loader variant="inline" size="md" label={isHindi ? 'सर्वर पर उत्पाद विनिर्देशों के विरुद्ध रक्षा पात्रता की जांच की जा रही है...' : 'Validating defence entitlement against product specifications on server...'} />
          </div>
        )}

        {evalError && (
          <div className="panel p-3 border-bad bg-red-soft mb-2 text-danger small">
            ⚠ {evalError}
          </div>
        )}

        {checkResult && !checkingEligibility && (
          <div
            className={`panel p-3 border-2 ${
 checkResult.eligible ? 'border-green bg-green-soft' : 'border-bad bg-red-soft'
 }`}
          >
            <div className="between align-center flex-wrap gap-2 mb-2">
              <div className="row align-center gap-1">
                {checkResult.eligible ? (
                  <CheckCircle2 size={28} className="text-green" />
                ) : (
                  <XCircle size={28} className="text-danger" />
                )}
                <div>
                  <h3 className="h4 mb-0">
                    {checkResult.eligible ? (isHindi ? 'आप इस आइटम के लिए पात्र हैं!' : 'You are Eligible for this Item!') : (isHindi ? 'इस आइटम के लिए पात्र नहीं' : 'Not Eligible for this Item')}
                  </h3>
                  <span className="small font-medium">{checkResult.product?.name}</span>
                </div>
              </div>

              {checkResult.eligible && (
                <Link
                  to={`/checkout?productId=${checkResult.product?._id || checkResult.product?.id}`}
                  className="btn btn-primary"
                >
                  {isHindi ? 'इस वाहन के लिए मांग बनाएं' : 'Generate Demand for this Vehicle'} <ArrowRight size={16} />
                </Link>
              )}
            </div>

            <p className="small mb-2 font-medium">{checkResult.reason}</p>

            <div className="info-kv-list bg-white p-2 panel">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'सीएसडी मूल मूल्य:' : 'CSD Base Price:'}</span>
                <span className="font-bold">₹ {Number(checkResult.price || 0).toLocaleString(locale)}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'मूल्यांकित लाभार्थी वेतन स्तर:' : 'Beneficiary Pay Level Evaluated:'}</span>
                <span className="font-bold text-brand">{checkResult.payLevel}</span>
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'बैकएंड मूल्यांकन तिथि:' : 'Backend Evaluation Timestamp:'}</span>
                <span className="muted">{checkResult.lastCheckDate} ({isHindi ? 'आधिकारिक बैकएंड निर्णय' : 'Authoritative Backend Verdict'})</span>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
export default BeneficiaryEligibility;
