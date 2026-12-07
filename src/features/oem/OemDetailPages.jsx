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

const unwrap = (raw) => (raw && raw.data && !Array.isArray(raw.data) && typeof raw.data === 'object' ? raw.data : raw);

/* ------------------------------------------------------------------ */
/* Dealer showroom                                                     */
/* ------------------------------------------------------------------ */
export function OemDealerDetail() {
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetOemDealerByIdQuery(id);
  const { data: products = [], isLoading: loadingProducts } = useGetOemDealerProductsQuery(id);
  const { data: appointments = [], isLoading: loadingAppointments } = useGetOemDealerAppointmentsQuery(id);
  const d = unwrap(raw) || {};
  const location = [d.city, d.state].filter(Boolean).join(', ');

  return (
    <DetailPage
      eyebrow="Dealership Dossier"
      title={d.name || 'Dealership'}
      subtitle={`Showroom Code: ${d.code || '—'} · Authorized OEM Representative`}
      backTo="/oem/dealers"
      backLabel="Back to Dealerships"
      status={<Badge variant={d.active ? 'success' : 'neutral'}>{d.active ? 'Active Dealer' : 'Inactive'}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Dealer Code', value: d.code || '—' },
        { label: 'Location', value: location || '—' },
        { label: 'Depot Appointments', value: appointments.length },
        { label: 'Authorized Models', value: products.length },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title="Showroom Details" icon={Store}>
              <DetailFields
                items={[
                  { label: 'Dealership Name', value: d.name, strong: true },
                  { label: 'Dealer Code', value: d.code, mono: true },
                  { label: 'Location', value: location },
                  { label: 'Phone', value: d.phone },
                  { label: 'Official Email', value: d.email },
                  { label: 'Address', value: d.address, wide: true },
                ]}
              />
            </DetailSection>

            <DetailSection title={`Authorized Vehicle Lineup (${products.length})`} icon={Package}>
              {loadingProducts ? (
                <Loader variant="inline" size="sm" label="Loading products" />
              ) : products.length === 0 ? (
                <DetailNote tone="info">No individual vehicle allotments configured yet. Use the "Dealer Products" tab to map models.</DetailNote>
              ) : (
                <div className="dp-doc-list">
                  {products.map((p, i) => (
                    <div key={p._id || i} className="dp-doc" style={{ color: 'inherit' }}>
                      <span>
                        {p.name}
                        <small style={{ display: 'block', fontWeight: 400, opacity: 0.7 }}>SKU: {p.sku}</small>
                      </span>
                      <b>₹ {(p.price || 0).toLocaleString('en-IN')}</b>
                    </div>
                  ))}
                </div>
              )}
            </DetailSection>
          </>
        }
        side={
          <DetailSection title={`Depot Appointments (${appointments.length})`} icon={Building2}>
            {loadingAppointments ? (
              <Loader variant="inline" size="sm" label="Loading appointments" />
            ) : appointments.length === 0 ? (
              <DetailNote tone="info">No explicit depot appointment records. Operating under primary OEM dealership scope.</DetailNote>
            ) : (
              <div className="dp-thread">
                {appointments.map((a, i) => (
                  <div key={a._id || i} className="dp-msg">
                    <b>{a.depotId?.code || 'Depot'}</b>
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
      setFormError('Please provide Chassis VIN and Engine Number for processing allocation.');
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
      setToast(`Order ${o.orderNo} updated to ${f.statusChoice}.`);
      setForm(null);
      refetch();
    } catch (err) {
      setFormError(err?.data?.message || err?.message || 'Failed to update order status.');
    }
  };

  return (
    <DetailPage
      eyebrow="Supply Order Dossier"
      title={o.orderNo || 'Supply Order'}
      subtitle="Institutional CSD Supply Order"
      backTo="/oem/orders"
      backLabel="Back to Supply Orders"
      status={<StatusBadge status={o.status} />}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Order Amount', value: formatCurrency(o.amount || 0), tone: 'ok' },
        { label: 'Dealership', value: o.dealerId?.name || '—' },
        { label: 'Regional Depot', value: o.depotId?.name || '—' },
        { label: 'Created', value: formatDate(o.createdAt) },
      ]}
    >
      {toast && <DetailNote tone="ok"><CheckCircle2 size={14} style={{ verticalAlign: '-2px' }} /> {toast}</DetailNote>}
      <DetailColumns
        main={
          <DetailSection title="Factory Dispatch & VIN Telemetry" icon={Truck}>
            <DetailFields
              items={[
                { label: 'Chassis / VIN', value: o.delivery?.chassisNo || o.delivery?.trackingNo, mono: true, strong: true },
                { label: 'Engine Number', value: o.delivery?.engineNo, mono: true },
                { label: 'Invoice Number', value: o.delivery?.invoiceNo, mono: true },
                { label: 'Dispatch Remarks', value: o.delivery?.remarks },
              ]}
            />
          </DetailSection>
        }
        side={
          canUpdate && (
            <DetailSection title="Update Order Status" icon={Edit3} subtitle="Advance the factory fulfilment lifecycle">
              <form onSubmit={submit}>
                {formError && (
                  <DetailNote tone="bad"><AlertCircle size={14} style={{ verticalAlign: '-2px' }} /> {formError}</DetailNote>
                )}
                <div className="dp-form-row">
                  <label htmlFor="oo-status">Target lifecycle state *</label>
                  <select id="oo-status" className="form-control" value={f.statusChoice} onChange={set('statusChoice')} required>
                    {o.status === 'PLACED' && <option value="PROCESSING">PROCESSING (Allocate Chassis & Engine)</option>}
                    {o.status === 'PROCESSING' && <option value="DISPATCHED">DISPATCHED (Factory Gate-Out)</option>}
                    {o.status === 'DISPATCHED' && <option value="DELIVERED">DELIVERED (Handover)</option>}
                    <option value={o.status}>{o.status} (update details only)</option>
                  </select>
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-ch">Chassis / VIN</label>
                  <input id="oo-ch" className="form-control font-mono" value={f.chassis} onChange={set('chassis')} placeholder="e.g. MA1TA2...9876" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-en">Engine number</label>
                  <input id="oo-en" className="form-control font-mono" value={f.engine} onChange={set('engine')} placeholder="e.g. E4N123456" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-inv">Commercial invoice no.</label>
                  <input id="oo-inv" className="form-control font-mono" value={f.invoice} onChange={set('invoice')} placeholder="e.g. INV-2026-9812" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-trk">Transit LR / tracking no.</label>
                  <input id="oo-trk" className="form-control font-mono" value={f.tracking} onChange={set('tracking')} placeholder="e.g. TRK-MH-9988" />
                </div>
                <div className="dp-form-row">
                  <label htmlFor="oo-note">Remarks</label>
                  <textarea id="oo-note" rows={2} className="form-control" value={f.note} onChange={set('note')} placeholder="Dispatch notes, carrier name..." />
                </div>
                <Button type="submit" variant="primary" loading={isUpdating}>Confirm Status Update</Button>
              </form>
            </DetailSection>
          )
        }
      />
    </DetailPage>
  );
}
