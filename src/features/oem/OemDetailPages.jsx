import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Store, Building2, Package, Phone, MapPin, Truck, Edit3, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  DetailPage,
  DetailColumns,
  DetailSection,
  DetailFields,
  DetailNote,
} from '../../components/common/DetailPage.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Loader from '../../components/common/Loader.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import {
  useGetOemDealerByIdQuery,
  useGetOemDealerProductsQuery,
  useGetOemDealerAppointmentsQuery,
  useGetOemOrderByIdQuery,
  useUpdateOemOrderStatusMutation,
} from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

const unwrap = (raw) => (raw && raw.data && !Array.isArray(raw.data) && typeof raw.data === 'object' ? raw.data : raw);

/* ------------------------------------------------------------------ */
/* Dealer showroom                                                     */
/* ------------------------------------------------------------------ */
export function OemDealerDetail() {
  const { isHindi, locale } = useTranslation();
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetOemDealerByIdQuery(id);
  const { data: products = [], isLoading: loadingProducts } = useGetOemDealerProductsQuery(id);
  const { data: appointments = [], isLoading: loadingAppointments } = useGetOemDealerAppointmentsQuery(id);
  const d = unwrap(raw) || {};
  const location = [d.city, d.state].filter(Boolean).join(', ');

  return (
    <DetailPage
      eyebrow={isHindi ? 'डीलरशिप डोज़ियर' : 'Dealership Dossier'}
      title={d.name || (isHindi ? 'डीलरशिप' : 'Dealership')}
      subtitle={`${isHindi ? 'शोरूम कोड:' : 'Showroom Code:'} ${d.code || '—'} · ${isHindi ? 'अधिकृत OEM प्रतिनिधि' : 'Authorized OEM Representative'}`}
      backTo="/oem/dealers"
      backLabel={isHindi ? 'डीलरशिप पर वापस जाएं' : 'Back to Dealerships'}
      status={<Badge variant={d.active ? 'success' : 'neutral'}>{d.active ? (isHindi ? 'सक्रिय डीलर' : 'Active Dealer') : (isHindi ? 'निष्क्रिय' : 'Inactive')}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'डीलर कोड' : 'Dealer Code', value: d.code || '—' },
        { label: isHindi ? 'स्थान' : 'Location', value: location || '—' },
        { label: isHindi ? 'डिपो नियुक्तियां' : 'Depot Appointments', value: appointments.length },
        { label: isHindi ? 'अधिकृत मॉडल' : 'Authorized Models', value: products.length },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title={isHindi ? 'शोरूम विवरण' : 'Showroom Details'} icon={Store}>
              <DetailFields
                items={[
                  { label: isHindi ? 'डीलरशिप नाम' : 'Dealership Name', value: d.name, strong: true },
                  { label: isHindi ? 'डीलर कोड' : 'Dealer Code', value: d.code, mono: true },
                  { label: isHindi ? 'स्थान' : 'Location', value: location },
                  { label: isHindi ? 'फ़ोन' : 'Phone', value: d.phone },
                  { label: isHindi ? 'आधिकारिक ईमेल' : 'Official Email', value: d.email },
                  { label: isHindi ? 'पता' : 'Address', value: d.address, wide: true },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? `अधिकृत वाहन श्रृंखला (${products.length})` : `Authorized Vehicle Lineup (${products.length})`} icon={Package}>
              {loadingProducts ? (
                <Loader variant="inline" size="sm" label={isHindi ? 'उत्पाद लोड हो रहे हैं' : 'Loading products'} />
              ) : products.length === 0 ? (
                <DetailNote tone="info">{isHindi ? 'अभी तक कोई व्यक्तिगत वाहन आवंटन कॉन्फ़िगर नहीं है। मॉडल मैप करने के लिए "डीलर उत्पाद" टैब का उपयोग करें।' : 'No individual vehicle allotments configured yet. Use the "Dealer Products" tab to map models.'}</DetailNote>
              ) : (
                <div className="dp-doc-list">
                  {products.map((p, i) => (
                    <div key={p._id || i} className="dp-doc" style={{ color: 'inherit' }}>
                      <span>
                        {p.name}
                        <small style={{ display: 'block', fontWeight: 400, opacity: 0.7 }}>SKU: {p.sku}</small>
                      </span>
                      <b>₹ {(p.price || 0).toLocaleString(locale)}</b>
                    </div>
                  ))}
                </div>
              )}
            </DetailSection>
          </>
        }
        side={
          <DetailSection title={isHindi ? `डिपो नियुक्तियां (${appointments.length})` : `Depot Appointments (${appointments.length})`} icon={Building2}>
            {loadingAppointments ? (
              <Loader variant="inline" size="sm" label={isHindi ? 'नियुक्तियां लोड हो रही हैं' : 'Loading appointments'} />
            ) : appointments.length === 0 ? (
              <DetailNote tone="info">{isHindi ? 'कोई स्पष्ट डिपो नियुक्ति रिकॉर्ड नहीं। प्राथमिक OEM डीलरशिप दायरे में कार्यरत।' : 'No explicit depot appointment records. Operating under primary OEM dealership scope.'}</DetailNote>
            ) : (
              <div className="dp-thread">
                {appointments.map((a, i) => (
                  <div key={a._id || i} className="dp-msg">
                    <b>{a.depotId?.code || (isHindi ? 'डिपो' : 'Depot')}</b>
                    {a.depotId?.name || '—'}{' '}
                    <Badge variant={a.status === 'APPROVED' || a.status === 'ACTIVE' ? 'success' : 'neutral'}>{a.status || '—'}</Badge>
                  </div>
                ))}
              </div>
            )}
          </DetailSection>
        }
      />
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* Supply order (+ status update form)                                 */
/* ------------------------------------------------------------------ */
const NEXT_STATUS = { PLACED: 'PROCESSING', PROCESSING: 'DISPATCHED', DISPATCHED: 'DELIVERED' };

export function OemOrderDetail() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetOemOrderByIdQuery(id);
  const [updateOrderStatus, { isLoading: isUpdating }] = useUpdateOemOrderStatusMutation();
  const o = unwrap(raw) || {};

  const [form, setForm] = useState(null); // lazily seeded from the order
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const f = form || {
    statusChoice: NEXT_STATUS[o.status] || o.status || '',
    chassis: o.delivery?.chassisNo || o.chassisNumber || '',
    engine: o.delivery?.engineNo || o.engineNumber || '',
    invoice: o.delivery?.invoiceNo || o.invoiceNumber || '',
    tracking: o.delivery?.trackingNo || '',
    note: '',
  };
  const set = (k) => (e) => setForm({ ...f, [k]: e.target.value });
  const canUpdate = o.status && !['DELIVERED', 'CANCELLED'].includes(o.status);

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (f.statusChoice === 'PROCESSING' && (!f.chassis.trim() || !f.engine.trim())) {
      setFormError(isHindi ? 'प्रोसेसिंग आवंटन के लिए कृपया चेसिस VIN और इंजन नंबर प्रदान करें।' : 'Please provide Chassis VIN and Engine Number for processing allocation.');
      return;
    }
    try {
      await updateOrderStatus({
        id: o._id || id,
        status: f.statusChoice,
        chassisNumber: f.chassis.trim() || undefined,
        engineNumber: f.engine.trim() || undefined,
        invoiceNumber: f.invoice.trim() || undefined,
        trackingNo: f.tracking.trim() || f.chassis.trim() || undefined,
        note: f.note.trim() || `Status updated to ${f.statusChoice} by OEM`,
      }).unwrap();
      setToast(
        isHindi
          ? `ऑर्डर ${o.orderNo} की स्थिति ${f.statusChoice} पर अपडेट की गई।`
          : `Order ${o.orderNo} updated to ${f.statusChoice}.`
      );
      setForm(null);
      refetch();
    } catch (err) {
      setFormError(err?.data?.message || err?.message || (isHindi ? 'ऑर्डर स्थिति अपडेट करने में विफल।' : 'Failed to update order status.'));
    }
  };

  return (
    <DetailPage
      eyebrow={isHindi ? 'सप्लाई ऑर्डर डोज़ियर' : 'Supply Order Dossier'}
      title={o.orderNo || (isHindi ? 'सप्लाई ऑर्डर' : 'Supply Order')}
      subtitle={isHindi ? 'संस्थागत सीएसडी सप्लाई ऑर्डर' : 'Institutional CSD Supply Order'}
      backTo="/oem/orders"
      backLabel={isHindi ? 'सप्लाई ऑर्डर पर वापस जाएं' : 'Back to Supply Orders'}
      status={<StatusBadge status={o.status} />}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'ऑर्डर राशि' : 'Order Amount', value: formatCurrency(o.amount || 0), tone: 'ok' },
        { label: isHindi ? 'डीलरशिप' : 'Dealership', value: o.dealerId?.name || '—' },
        { label: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot', value: o.depotId?.name || '—' },
        { label: isHindi ? 'निर्मित' : 'Created', value: formatDate(o.createdAt) },
      ]}
    >
      {toast && <DetailNote tone="ok"><CheckCircle2 size={14} style={{ verticalAlign: '-2px' }} /> {toast}</DetailNote>}
      <DetailColumns
        main={
          <DetailSection title={isHindi ? 'फ़ैक्टरी डिस्पैच एवं VIN टेलीमेट्री' : 'Factory Dispatch & VIN Telemetry'} icon={Truck}>
            <DetailFields
              items={[
                { label: isHindi ? 'चेसिस / VIN' : 'Chassis / VIN', value: o.delivery?.chassisNo || o.delivery?.trackingNo, mono: true, strong: true },
                { label: isHindi ? 'इंजन संख्या' : 'Engine Number', value: o.delivery?.engineNo, mono: true },
                { label: isHindi ? 'चालान संख्या' : 'Invoice Number', value: o.delivery?.invoiceNo, mono: true },
                { label: isHindi ? 'डिस्पैच टिप्पणी' : 'Dispatch Remarks', value: o.delivery?.remarks },
              ]}
            />
          </DetailSection>
        }
        side={
          canUpdate && (
            <DetailSection
              title={isHindi ? 'ऑर्डर स्थिति अपडेट करें' : 'Update Order Status'}
              icon={Edit3}
              subtitle={isHindi ? 'फ़ैक्टरी पूर्ति जीवनचक्र को आगे बढ़ाएं' : 'Advance the factory fulfilment lifecycle'}
            >
              <form onSubmit={submit}>
                {formError && (
                  <DetailNote tone="bad"><AlertCircle size={14} style={{ verticalAlign: '-2px' }} /> {formError}</DetailNote>
                )}
                <div className="dp-form-row">
                  <label htmlFor="oo-status">{isHindi ? 'लक्ष्य जीवनचक्र स्थिति *' : 'Target lifecycle state *'}</label>
                  <select id="oo-status" className="form-control" value={f.statusChoice} onChange={set('statusChoice')} required>
                    {o.status === 'PLACED' && <option value="PROCESSING">{isHindi ? 'PROCESSING (चेसिस व इंजन आवंटित करें)' : 'PROCESSING (Allocate Chassis & Engine)'}</option>}
                    {o.status === 'PROCESSING' && <option value="DISPATCHED">{isHindi ? 'DISPATCHED (फ़ैक्टरी से प्रेषित)' : 'DISPATCHED (Factory Gate-Out)'}</option>}
                    {o.status === 'DISPATCHED' && <option value="DELIVERED">{isHindi ? 'DELIVERED (हैंडओवर)' : 'DELIVERED (Handover)'}</option>}
                    <option value={o.status}>{o.status} ({isHindi ? 'केवल विवरण अपडेट करें' : 'update details only'})</option>
                  </select>
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-ch">{isHindi ? 'चेसिस / VIN' : 'Chassis / VIN'}</label>
                  <input id="oo-ch" className="form-control font-mono" value={f.chassis} onChange={set('chassis')} placeholder="e.g. MA1TA2...9876" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-en">{isHindi ? 'इंजन संख्या' : 'Engine number'}</label>
                  <input id="oo-en" className="form-control font-mono" value={f.engine} onChange={set('engine')} placeholder="e.g. E4N123456" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-inv">{isHindi ? 'वाणिज्यिक चालान संख्या' : 'Commercial invoice no.'}</label>
                  <input id="oo-inv" className="form-control font-mono" value={f.invoice} onChange={set('invoice')} placeholder="e.g. INV-2026-9812" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-trk">{isHindi ? 'ट्रांजिट LR / ट्रैकिंग सं.' : 'Transit LR / tracking no.'}</label>
                  <input id="oo-trk" className="form-control font-mono" value={f.tracking} onChange={set('tracking')} placeholder="e.g. TRK-MH-9988" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-note">{isHindi ? 'टिप्पणी' : 'Remarks'}</label>
                  <textarea id="oo-note" rows={2} className="form-control" value={f.note} onChange={set('note')} placeholder={isHindi ? 'डिस्पैच नोट्स, कैरियर नाम...' : 'Dispatch notes, carrier name...'} />
                </div>
                <Button type="submit" variant="primary" loading={isUpdating}>{isHindi ? 'स्थिति अपडेट की पुष्टि करें' : 'Confirm Status Update'}</Button>
              </form>
            </DetailSection>
          )
        }
      />
    </DetailPage>
  );
}
