import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';

import { useGetOemDealersQuery, useGetOemProductsQuery, useCreateOemDealerProductMutation } from '../../redux/api/oemApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function OemDealerProductFormPage() {
  const { isHindi, locale } = useTranslation();
  const navigate = useNavigate();

  const { data: dealersData, isLoading: isLoadingDealers } = useGetOemDealersQuery({ limit: 100, active: true });
  const { data: productsData, isLoading: isLoadingProducts } = useGetOemProductsQuery({ limit: 100, status: 'ACTIVE' });
  const [createMapping, { isLoading: isCreating }] = useCreateOemDealerProductMutation();

  const dealers = dealersData?.items || [];
  const products = productsData?.items || [];

  const [formDealerId, setFormDealerId] = useState('');
  const [formProductId, setFormProductId] = useState('');
  const [formAvailability, setFormAvailability] = useState('AVAILABLE');
  const [formDeliveryDays, setFormDeliveryDays] = useState('');
  const [formError, setFormError] = useState('');

  const selectedDealer = dealers.find((d) => d._id === formDealerId);
  const selectedProduct = products.find((p) => p._id === formProductId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formDealerId || !formProductId) {
      setFormError(isHindi ? 'कृपया एक अधिकृत डीलरशिप शोरूम और एक सूचीबद्ध वाहन मॉडल दोनों चुनें।' : 'Please select both an authorized dealership showroom and an empaneled vehicle model.');
      return;
    }

    try {
      await createMapping({
        dealerId: formDealerId,
        productId: formProductId,
        availabilityStatus: formAvailability || undefined,
        estimatedDeliveryDays: formDeliveryDays ? Number(formDeliveryDays) : undefined,
      }).unwrap();

      navigate('/oem/dealer-products', {
        state: {
          toast: isHindi
            ? `${selectedProduct?.name || 'वाहन मॉडल'} के लिए डीलरशिप शोरूम सफलतापूर्वक अधिकृत हो गया।`
            : `Dealership showroom authorized for ${selectedProduct?.name || 'vehicle model'} successfully.`,
        },
      });
    } catch (err) {
      setFormError(err?.data?.message || err?.message || (isHindi ? 'मॉडल के लिए डीलरशिप अधिकृत करने में विफल।' : 'Failed to authorize dealership for model.'));
    }
  };

  if (isLoadingDealers || isLoadingProducts) {
    return (
      <div className="py-xxl">
        <Loader label={isHindi ? 'अधिकृत डीलरशिप और वाहन मॉडल लोड हो रहे हैं...' : 'Loading authorized dealerships and vehicle models...'} />
      </div>
    );
  }

  return (
    <div className="oem-dealer-product-form-page space-y-6 maxw-4xl mx-auto">
      <PageHeader
        title={isHindi ? 'वाहन मॉडल के लिए डीलरशिप अधिकृत करें' : 'Authorize Dealership for Vehicle Model'}
        subtitle={isHindi ? 'एक सूचीबद्ध क्षेत्रीय डीलरशिप शोरूम को रक्षा दर वाहनों के स्टॉक, बुकिंग और हैंडओवर की अनुमति दें' : 'Grant an empaneled regional dealership showroom permission to stock, book, and handover defense rate vehicles'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'डीलर उत्पाद' : 'Dealer Products', href: '/oem/dealer-products' },
          { label: isHindi ? 'शोरूम अधिकृत करें' : 'Authorize Showroom' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate('/oem/dealer-products')}
          >
            {isHindi ? 'आवंटनों पर वापस जाएं' : 'Back to Allotments'}
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-start gap-3 shadow-sm">
            <AlertCircle size={18} className="mt-hair flex-shrink-0" />
            <div>
              <div className="font-semibold">{isHindi ? 'सत्यापन त्रुटि' : 'Validation Error'}</div>
              <div>{formError}</div>
            </div>
          </div>
        )}

        <Card
          title={isHindi ? 'डीलरशिप शोरूम व वाहन चयन' : 'Dealership Showroom & Vehicle Selection'}
          subtitle={isHindi ? 'अधिकृत वाहन SKU के साथ सूचीबद्ध डीलरशिप स्थान जोड़ें' : 'Pair an empaneled dealership location with an authorized vehicle SKU'}
        >
          <div className="grid grid-cols-1 cols-md-2 gap-4">
            <div className="form-field">
              <label className="form-label font-medium text-slate-700">
                {isHindi ? 'डीलरशिप शोरूम चुनें' : 'Select Dealership Showroom'} <span className="text-red-500">*</span>
              </label>
              <select
                className="form-control"
                value={formDealerId}
                onChange={(e) => setFormDealerId(e.target.value)}
                required
              >
                <option value="">{isHindi ? '-- डीलरशिप शोरूम चुनें --' : '-- Choose Dealership Showroom --'}</option>
                {dealers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} · {d.city}, {d.state} ({d.code})
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1">{isHindi ? 'सीएसडी नेटवर्क में प्रमाणित सक्रिय शोरूम होना चाहिए।' : 'Must be an active showroom certified in the CSD network.'}</p>
            </div>

            <div className="form-field">
              <label className="form-label font-medium text-slate-700">
                {isHindi ? 'सूचीबद्ध वाहन मॉडल चुनें' : 'Select Empaneled Vehicle Model'} <span className="text-red-500">*</span>
              </label>
              <select
                className="form-control"
                value={formProductId}
                onChange={(e) => setFormProductId(e.target.value)}
                required
              >
                <option value="">{isHindi ? '-- वाहन मॉडल चुनें --' : '-- Choose Vehicle Model --'}</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (SKU: {p.sku}) · ₹ {(p.price || 0).toLocaleString(locale)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1">{isHindi ? 'AFD रिलीज़ के लिए OEM कैटलॉग में सक्रिय मॉडल।' : 'Active model listed in OEM catalog for AFD release.'}</p>
            </div>
          </div>

          {(selectedDealer || selectedProduct) && (
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
              <div className="font-semibold text-slate-800">{isHindi ? 'आवंटन सारांश:' : 'Allotment Summary:'}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="font-medium text-slate-500">{isHindi ? 'शोरूम:' : 'Showroom:'}</span>{' '}
                  <span className="font-semibold text-slate-800">{selectedDealer?.name || (isHindi ? 'चयनित नहीं' : 'Not selected')}</span>
                  {selectedDealer?.code && ` (${selectedDealer.code})`}
                </div>
                <div>
                  <span className="font-medium text-slate-500">{isHindi ? 'स्थान:' : 'Location:'}</span>{' '}
                  <span>{selectedDealer?.city ? `${selectedDealer.city}, ${selectedDealer.state}` : '—'}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">{isHindi ? 'वाहन:' : 'Vehicle:'}</span>{' '}
                  <span className="font-semibold text-slate-800">{selectedProduct?.name || (isHindi ? 'चयनित नहीं' : 'Not selected')}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">{isHindi ? 'इंडेक्स / SKU:' : 'Index / SKU:'}</span>{' '}
                  <span className="font-mono">{selectedProduct?.sku || '—'}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card
          title={isHindi ? 'उपलब्धता एवं हैंडओवर प्रतिबद्धताएं' : 'Availability & Handover Commitments'}
          subtitle={isHindi ? 'डिफ़ॉल्ट शोरूम इन्वेंटरी स्थिति और अनुमानित ग्राहक डिलीवरी समयरेखा कॉन्फ़िगर करें' : 'Configure default showroom inventory posture and estimated customer delivery timeline'}
        >
          <div className="grid grid-cols-1 cols-md-2 gap-4">
            <div className="form-field">
              <label className="form-label font-medium text-slate-700">
                {isHindi ? 'प्रारंभिक स्टॉक उपलब्धता' : 'Initial Stock Availability'}
              </label>
              <select
                className="form-control font-medium"
                value={formAvailability}
                onChange={(e) => setFormAvailability(e.target.value)}
              >
                <option value="AVAILABLE">{isHindi ? 'AVAILABLE (तत्काल आवंटन के लिए स्टॉक में)' : 'AVAILABLE (In Stock for Immediate Allotment)'}</option>
                <option value="WAITING_PERIOD">{isHindi ? 'WAITING_PERIOD (पारगमन / बुकिंग कतार)' : 'WAITING_PERIOD (Transit / Booking Queue)'}</option>
                <option value="UNAVAILABLE">{isHindi ? 'UNAVAILABLE (अस्थायी रोक)' : 'UNAVAILABLE (Temporary Hold)'}</option>
              </select>
              <p className="text-xs text-slate-500 mt-1">{isHindi ? 'शोरूम इन्वेंटरी दृश्य में लाभार्थियों को दिखाई देने वाली स्थिति।' : 'Status shown to beneficiaries in showroom inventory view.'}</p>
            </div>

            <div className="form-field">
              <label className="form-label font-medium text-slate-700">
                {isHindi ? 'अनुमानित हैंडओवर दिन' : 'Estimated Handover Days'}
              </label>
              <div className="relative">
                <input
                  type="number"
                  className="form-control font-mono font-medium"
                  placeholder={isHindi ? 'उदा. 15' : 'e.g. 15'}
                  value={formDeliveryDays}
                  onChange={(e) => setFormDeliveryDays(e.target.value)}
                  min="1"
                  max="180"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">{isHindi ? 'मांग अनुमोदन से वाहन हैंडओवर तक अपेक्षित कार्यदिवस।' : 'Expected business days from demand approval to vehicle handover.'}</p>
            </div>
          </div>
        </Card>

        <div className="flex items-center justify-between pt-lg border-t border-slate-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/oem/dealer-products')}
          >
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </Button>

          <Button
            type="submit"
            variant="primary"
            icon={Save}
            loading={isCreating}
          >
            {isHindi ? 'शोरूम आवंटन अधिकृत करें' : 'Authorize Showroom Allotment'}
          </Button>
        </div>
      </form>
    </div>
  );
}
