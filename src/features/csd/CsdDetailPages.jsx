import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Package,
  Warehouse,
  User,
  FileText,
  ExternalLink,
  CreditCard,
  Truck,
  Edit2,
  MapPin,
  Phone,
  Building2,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';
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
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import { STATUS_LABELS, paymentMethodLabel, upper } from '../../utils/demandStatus.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES, ROLE_LABELS } from '../../permissions/roles.js';
import { useGetDemandByIdQuery, useGetOrderByIdQuery } from '../../redux/api/demandApi.js';
import { useGetPaymentByIdQuery, useReverifyGatewayPaymentMutation, useCompleteRefundMutation } from '../../redux/api/paymentApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import {
  useGetTicketByIdQuery,
  useUpdateTicketStatusMutation,
  useAddTicketMessageMutation,
} from '../../redux/api/ticketApi.js';
import { useGetBeneficiariesQuery, useGetUsersQuery, useUpdateUserStatusMutation } from '../../redux/api/adminApi.js';
import {
  useGetOemsQuery,
  useGetOemByIdQuery,
  useGetDealerByIdQuery,
  useGetDepotByIdQuery,
  useGetUrcByIdQuery,
  useGetUrcsQuery,
  useGetPriceZonesQuery,
} from '../../redux/api/orgApi.js';
import { useGetCategoriesQuery } from '../../redux/api/productApi.js';

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
const asList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};
const idOf = (o) => String(o?._id || o?.id || '');
const unwrap = (raw) => (raw && raw.data && !Array.isArray(raw.data) && typeof raw.data === 'object' ? raw.data : raw);

const demandTone = (status) => {
  const s = upper(status);
  if (['COMPLETED'].includes(s)) return 'success';
  if (['APPROVED', 'SUPPLY_ORDER_ISSUED'].includes(s)) return 'brand';
  if (['REJECTED', 'CANCELLED'].includes(s)) return 'danger';
  return 'warning';
};
const payTone = (p) => (p === 'PAID' ? 'success' : p === 'UNPAID' ? 'warning' : p === 'FAILED' ? 'danger' : 'neutral');
const prettyStatus = (s) => STATUS_LABELS[upper(s)] || String(s || '—').replace(/_/g, ' ');

const ActiveBadge = ({ active }) => <Badge variant={active ? 'success' : 'danger'}>{active ? 'ACTIVE' : 'INACTIVE'}</Badge>;

/* ------------------------------------------------------------------ */
/* 1. DEMAND                                                           */
/* ------------------------------------------------------------------ */
export function CsdDemandDetail() {
  const { id } = useParams();
  const { pathname } = useLocation();
  const listPath = pathname.startsWith('/admin') ? '/admin/demands' : '/csd/demands';
  const { data: raw, isLoading, isError, refetch } = useGetDemandByIdQuery(id);
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  const { data: oems = [] } = useGetOemsQuery();
  const d = unwrap(raw) || {};

  const beneficiary = d.beneficiaryId || {};
  const applicantName = beneficiary.name || beneficiary.fullName || d.userId?.name || 'Applicant';
  const cardOrServiceNo = beneficiary.cardId || beneficiary.serviceNumber || '';
  const serviceOrg = [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ');
  const entitlementLabel = beneficiary.entitlement || beneficiary.rank || 'Armed Forces';
  const payLevelText = [d.payLevel, beneficiary.payLevel].filter(Boolean).join(' / ');

  const resolvedZone = useMemo(() => {
    const rawZone = d.priceZoneId;
    if (rawZone && typeof rawZone === 'object') return rawZone;
    if (rawZone) {
      const byId = (Array.isArray(priceZones) ? priceZones : []).find((z) => String(z._id || z.id) === String(rawZone));
      if (byId) return byId;
    }
    return null;
  }, [d.priceZoneId, priceZones]);

  const resolvedOem = useMemo(() => {
    const rawOem = d.oemId;
    if (rawOem && typeof rawOem === 'object') return rawOem;
    if (rawOem) {
      return (Array.isArray(oems) ? oems : []).find((o) => String(o._id || o.id) === String(rawOem)) || null;
    }
    return null;
  }, [d.oemId, oems]);

  const stages = useMemo(() => {
    const st = upper(d.status);
    const pay = upper(d.paymentStatus);
    const terminal = ['REJECTED', 'CANCELLED', 'EXPIRED', 'REFUNDED'].includes(st);
    return [
      { label: 'Indent raised by beneficiary', done: true, note: formatDate(d.createdAt, true) },
      { label: 'Scrutinised & approved by depot', done: !['CREATED'].includes(st) && !terminal },
      { label: 'Payment made', done: ['PAID', 'PENDING_VERIFICATION'].includes(pay) },
      { label: 'Payment verified at depot', done: ['PROCESSING', 'SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(st) && pay === 'PAID' },
      { label: 'Supply order issued to URC', done: ['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(st), note: d.supplyOrderIssuedAt ? formatDate(d.supplyOrderIssuedAt, true) : undefined },
      { label: 'Delivery completed', done: st === 'COMPLETED', note: d.completedAt ? formatDate(d.completedAt, true) : undefined },
    ];
  }, [d]);

  const firstPending = stages.findIndex((s) => !s.done);
  const docs = Array.isArray(d.documents) ? d.documents : [];
  const payments = Array.isArray(d.payments) ? d.payments : [];
  const history = Array.isArray(d.statusHistory) ? d.statusHistory : [];
  const pd = d.paymentDetails || null;
  const soDocs = d.supplyOrderDocs || null;
  const supplyDocLinks = [
    soDocs?.officialReceiptUrl ? { label: 'Official Receipt', url: soDocs.officialReceiptUrl } : null,
    soDocs?.supplyOrderUrl ? { label: 'Supply Order', url: soDocs.supplyOrderUrl } : null,
    soDocs?.authorityLetterUrl ? { label: 'Authority Letter', url: soDocs.authorityLetterUrl } : null,
  ].filter(Boolean);

  const deliveryText = [
    d.deliveryAddress?.address,
    d.deliveryAddress?.city,
    d.deliveryAddress?.state,
    d.deliveryAddress?.pinCode,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <DetailPage
      eyebrow="AFD Demand Indent"
      title={d.demandNo || 'Demand'}
      subtitle={`${d.productSnapshot?.name || d.productId?.name || 'AFD Item'} · ${applicantName}${d.supplyOrderNo ? ` · SO: ${d.supplyOrderNo}` : ''}`}
      backTo={listPath}
      backLabel="Back to Demands"
      status={<Badge variant={demandTone(d.status)}>{prettyStatus(d.status)}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Sanction Amount', value: formatCurrency(d.totalAmount, 2), tone: 'ok' },
        { label: 'Payment', value: d.paymentStatus || 'UNPAID', hint: d.paymentMethod ? paymentMethodLabel(d.paymentMethod) : undefined, tone: d.paymentStatus === 'PAID' ? 'ok' : 'warn' },
        { label: 'Regional Depot', value: d.depotId?.name || '—', hint: d.depotId?.code || undefined },
        { label: 'Raised On', value: formatDate(d.createdAt), hint: d.supplyOrderNo ? `SO: ${d.supplyOrderNo}` : undefined },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title="Beneficiary" icon={User} subtitle="Person who raised this indent">
              <DetailFields
                items={[
                  { label: 'Applicant', value: applicantName, strong: true },
                  { label: 'Canteen Card ID', value: cardOrServiceNo, mono: true },
                  { label: 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: 'Service / Organization', value: serviceOrg },
                  { label: 'Entitlement', value: entitlementLabel },
                  { label: 'Pay Level (Demand / Profile)', value: payLevelText },
                  { label: 'PAN', value: beneficiary.pan, mono: true },
                  {
                    label: 'Verification Status',
                    value: beneficiary.verificationStatus ? (
                      <Badge variant={['VERIFIED', 'APPROVED'].includes(beneficiary.verificationStatus) ? 'success' : 'warning'}>
                        {beneficiary.verificationStatus}
                      </Badge>
                    ) : '—',
                  },
                  { label: 'Current Status', value: <Badge variant={demandTone(d.status)}>{prettyStatus(d.status)}</Badge> },
                ]}
              />
            </DetailSection>

            <DetailSection title="Product & Pricing" icon={Package}>
              <DetailFields
                items={[
                  { label: 'Product', value: d.productSnapshot?.name || d.productId?.name, strong: true },
                  { label: 'SKU / Index No', value: d.productSnapshot?.sku || d.productId?.sku, mono: true },
                  { label: 'Selected Colour', value: d.selectedColor || 'Standard' },
                  { label: 'Quantity', value: `${d.quantity || 1} Unit(s)` },
                  { label: 'HSN Code', value: d.productId?.attributes?.hsnCode, mono: true },
                  {
                    label: 'Price Zone',
                    value: resolvedZone
                      ? `${resolvedZone.name || resolvedZone.code}${resolvedZone.code && resolvedZone.name !== resolvedZone.code ? ` (${resolvedZone.code})` : ''}`
                      : d.priceZone || d.state || '—',
                  },
                  { label: 'Price Source', value: d.productSnapshot?.priceSource },
                  { label: 'Unit / Dealer Price', value: formatCurrency(d.unitPrice ?? d.productSnapshot?.price, 2) },
                  ...(d.priceBreakup
                    ? [
                        { label: 'SKU-Zone Code', value: d.priceBreakup.skuZoneCode, mono: true },
                        { label: 'Tax Class', value: d.priceBreakup.taxClass },
                        { label: 'Subtotal', value: formatCurrency(d.priceBreakup.subtotal, 2) },
                        {
                          label: `GST (${d.priceBreakup.gstPercent ?? 0}%)`,
                          value: `CGST ${formatCurrency(d.priceBreakup.cgst, 2)} + SGST ${formatCurrency(d.priceBreakup.sgst, 2)}`,
                        },
                        {
                          label: `Incidental (${d.priceBreakup.incidentalPercent ?? 0}%)`,
                          value: formatCurrency(d.priceBreakup.incidental, 2),
                        },
                        { label: 'TCS', value: formatCurrency(d.priceBreakup.tcs, 2) },
                      ]
                    : []),
                  { label: 'Final Payable', value: formatCurrency(d.totalAmount, 2), strong: true },
                ]}
              />
            </DetailSection>

            <DetailSection title="Operational & Commercial Allocation" icon={Warehouse}>
              <DetailFields
                items={[
                  { label: 'Supply Order No', value: d.supplyOrderNo || 'Not issued yet', mono: true, strong: Boolean(d.supplyOrderNo) },
                  {
                    label: 'OEM / Manufacturer',
                    value: resolvedOem
                      ? `${resolvedOem.name}${resolvedOem.code ? ` (${resolvedOem.code})` : ''}`
                      : typeof d.oemId === 'string'
                        ? d.oemId
                        : '—',
                  },
                  {
                    label: 'Commercial Dealer',
                    value: d.dealerId?.name ? `${d.dealerId.name}${d.dealerId.code ? ` (${d.dealerId.code})` : ''}` : '—',
                    strong: true,
                  },
                  { label: 'Dealer Location', value: [d.dealerId?.city, d.dealerId?.state].filter(Boolean).join(', ') },
                  {
                    label: 'Regional Depot',
                    value: d.depotId?.name ? `${d.depotId.name}${d.depotId.code ? ` (${d.depotId.code})` : ''}` : '—',
                  },
                  {
                    label: 'Station URC',
                    value: d.urcId?.name ? `${d.urcId.name}${d.urcId.code ? ` (${d.urcId.code})` : ''}` : '—',
                  },
                  { label: 'Delivery Mobile', value: d.deliveryAddress?.mobile, mono: true },
                  {
                    label: 'Eligibility Check',
                    value: d.eligibility
                      ? `${d.eligibility.eligible ? 'Eligible' : 'Ineligible'}${d.eligibility.reason ? ` (${d.eligibility.reason})` : ''}`
                      : '—',
                  },
                  {
                    label: 'Loan Details',
                    value: d.loan?.isLoan ? `${formatCurrency(d.loan.loanAmount, 2)} (${d.loan.bankName || 'Bank'})` : 'No Loan',
                  },
                  {
                    label: 'Dealer Verification',
                    value: d.dealerVerification?.chassisNo
                      ? `${d.dealerVerification.status} · Chassis ${d.dealerVerification.chassisNo}`
                      : d.dealerVerification?.status || 'PENDING',
                  },
                  { label: 'Delivery & Registration Address', value: deliveryText, wide: true },
                ]}
              />
            </DetailSection>

            <DetailSection title="Payment & Treasury Verification" icon={CreditCard}>
              <DetailFields
                items={[
                  { label: 'Payment Mode', value: paymentMethodLabel(d.paymentMethod) },
                  { label: 'Payment Status', value: <Badge variant={payTone(d.paymentStatus)}>{d.paymentStatus || 'UNPAID'}</Badge> },
                  ...(pd
                    ? [
                        { label: 'OR Number & Date', value: [pd.orNumber, pd.orDate].filter(Boolean).join(' · '), mono: true },
                        { label: 'Bank Ref / UTR', value: pd.bankRefNumber, mono: true },
                        { label: 'PO Number & Date', value: [pd.poNumber, pd.poDate].filter(Boolean).join(' · '), mono: true },
                        { label: 'Total Received by CSD', value: formatCurrency(pd.totalAmountReceived, 2), strong: true },
                        { label: 'Excess / TCS', value: `Excess ${formatCurrency(pd.excessPayment, 2)} · TCS ${formatCurrency(pd.tcsCollected, 2)}` },
                        { label: 'Recorded On', value: formatDate(pd.recordedAt, true) },
                      ]
                    : []),
                ]}
              />

              {payments.length > 0 && (
                <div className="dp-doc-list" style={{ marginTop: 12 }}>
                  {payments.map((p, idx) => {
                    const bankInfo = p.transferDetails?.self;
                    const receiptUrl = p.transferDetails?.receiptUrl;
                    return (
                      <div key={p._id || idx} className="dp-doc" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <strong>{p.paymentNo || 'Payment'}</strong> · {p.method || p.provider} · {formatCurrency(p.amount, 2)}
                          {p.gatewayTxnId ? ` · UTR/Txn: ${p.gatewayTxnId}` : ''}
                          {bankInfo?.bankName ? ` · ${bankInfo.bankName}${bankInfo.ifsc ? ` (${bankInfo.ifsc})` : ''}` : ''}
                          {p.paidAt ? ` · Paid ${formatDate(p.paidAt, true)}` : ''}
                        </div>
                        {receiptUrl && (
                          <a href={receiptUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            Receipt <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </DetailSection>

            {(d.rejectionReason || (d.rejectionHistory || []).length > 0) && (
              <DetailSection title="Rejection Details" icon={FileText}>
                <DetailNote tone="bad">
                  {d.rejectionReason || (d.rejectionHistory || []).map((r) => r.reason).filter(Boolean).join(' | ')}
                </DetailNote>
              </DetailSection>
            )}

            {supplyDocLinks.length > 0 && (
              <DetailSection
                title="Local Supply Order Documents"
                icon={FileText}
                subtitle={soDocs?.uploadedAt ? `Uploaded on ${formatDate(soDocs.uploadedAt, true)}` : undefined}
              >
                <div className="dp-doc-list">
                  {supplyDocLinks.map((doc) => (
                    <a key={doc.label} className="dp-doc" href={doc.url} target="_blank" rel="noopener noreferrer">
                      <span>{doc.label}</span>
                      <ExternalLink size={14} />
                    </a>
                  ))}
                </div>
              </DetailSection>
            )}

            {docs.length > 0 && (
              <DetailSection title="Uploaded Verification Documents" icon={FileText}>
                <div className="dp-doc-list">
                  {docs.map((doc, i) => (
                    <a key={doc._id || i} className="dp-doc" href={doc.url || doc.fileUrl || '#'} target="_blank" rel="noopener noreferrer">
                      <span>{doc.name || doc.type || `Document ${i + 1}`}{doc.type && doc.name ? ` (${doc.type})` : ''}</span>
                      <ExternalLink size={14} />
                    </a>
                  ))}
                </div>
              </DetailSection>
            )}
          </>
        }
        side={
          <>
            <DetailSection title="Progress" icon={Clock} subtitle="Where this indent stands">
              <ol className="dp-steps">
                {stages.map((s, i) => (
                  <li key={s.label} className={`dp-step ${s.done ? 'is-done' : i === firstPending ? 'is-current' : ''}`}>
                    <span className="dp-step-dot">{s.done ? '✓' : i + 1}</span>
                    <div>
                      <div className="dp-step-label">{s.label}</div>
                      {s.note && <div className="dp-step-note">{s.note}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            </DetailSection>

            {history.length > 0 && (
              <DetailSection title="Status History" icon={Clock}>
                <ol className="dp-steps">
                  {history.map((h, i) => (
                    <li key={i} className="dp-step is-done">
                      <span className="dp-step-dot">✓</span>
                      <div>
                        <div className="dp-step-label">{prettyStatus(h.to || h.status)}</div>
                        <div className="dp-step-note">
                          {formatDate(h.at || h.date || h.createdAt, true)}
                          {h.remarks || h.note ? ` · ${h.remarks || h.note}` : ''}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </DetailSection>
            )}
          </>
        }
      />
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 2. BENEFICIARY                                                      */
/* ------------------------------------------------------------------ */
export function CsdBeneficiaryDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const isDirector = user?.role === ROLES.CS_DIRECTOR;
  const { data, isLoading, isError, refetch } = useGetBeneficiariesQuery({});
  const b = asList(data).find((x) => idOf(x) === String(id)) || state?.row || null;

  const status = b?.verificationStatus;
  const verified = status === 'APPROVED' || status === 'VERIFIED';

  return (
    <DetailPage
      eyebrow="Beneficiary Dossier"
      title={b?.name || b?.fullName || 'Beneficiary'}
      subtitle={`Service No: ${b?.serviceNumber || 'N/A'} · Rank: ${b?.rank || 'Armed Forces'}`}
      backTo="/csd/beneficiaries"
      backLabel="Back to Beneficiary Registry"
      status={<Badge variant={verified ? 'success' : status === 'REJECTED' ? 'danger' : 'warning'}>{verified ? 'VERIFIED' : status === 'REJECTED' ? 'REJECTED' : 'PENDING'}</Badge>}
      loading={isLoading && !b}
      error={!isLoading && !b}
      onRetry={refetch}
      summary={[
        { label: 'Service Number', value: b?.serviceNumber || 'N/A' },
        { label: 'Pay Level', value: `Level ${b?.payLevel || '1'}` },
        { label: 'Category', value: b?.category || 'DEFENCE' },
        { label: 'Registered On', value: formatDate(b?.createdAt) },
      ]}
    >
      {b && (
        <DetailColumns
          main={
            <>
              <DetailSection title="Service Details" icon={ShieldCheck}>
                <DetailFields
                  items={[
                    { label: 'Full Name', value: b.name || b.fullName, strong: true },
                    { label: 'Service Number', value: b.serviceNumber, mono: true },
                    { label: 'Rank / Cadre', value: b.rank || 'Armed Forces' },
                    { label: 'Pay Level', value: `Level ${b.payLevel || '1'}` },
                    { label: 'Entitlement Category', value: b.category || 'DEFENCE' },
                    { label: 'Verification Status', value: verified ? 'VERIFIED' : status || 'PENDING' },
                  ]}
                />
              </DetailSection>
              <DetailSection title="Identity & Card" icon={CreditCard}>
                <DetailFields
                  items={[
                    { label: 'PAN', value: b.pan, mono: true },
                    { label: 'Canteen Grocery Card', value: b.cardId || 'CSD-CARD', mono: true },
                    { label: 'Mobile', value: b.mobile || b.phone },
                    { label: 'Email', value: b.email },
                    { label: 'Registration Date', value: formatDate(b.createdAt, true) },
                  ]}
                />
              </DetailSection>
            </>
          }
          side={
            !isDirector && (
              <DetailSection title="Governance Rule" icon={ShieldCheck}>
                <DetailNote tone="info">
                  Admin &amp; CSD-HO have strictly <b>view-only</b> access to the Beneficiary Registry. Registration approvals and
                  profile modifications are exclusively exercised by the <b>CS Director</b>.
                </DetailNote>
              </DetailSection>
            )
          }
        />
      )}
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 3. PAYMENT                                                          */
/* ------------------------------------------------------------------ */
export function CsdPaymentDetail() {
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetPaymentByIdQuery(id);
  const [reverifyPayment, { isLoading: isVerifying }] = useReverifyGatewayPaymentMutation();
  const [completeRefund, { isLoading: isCompletingRefund }] = useCompleteRefundMutation();
  const [notice, setNotice] = useState({ tone: 'ok', text: '' });
  const [refundRefs, setRefundRefs] = useState({});
  const p = unwrap(raw) || {};

  const rawDemandId = typeof p.demandId === 'string' ? p.demandId : p.demandId?._id || '';
  const rawOrderId = typeof p.orderId === 'string' ? p.orderId : p.orderId?._id || '';
  const needsDemandFallback = Boolean(rawDemandId && (typeof p.demandId !== 'object' || typeof p.beneficiaryId !== 'object'));
  const needsOrderFallback = Boolean(rawOrderId && typeof p.orderId !== 'object');

  const { data: fallbackDemandRaw } = useGetDemandByIdQuery(rawDemandId, { skip: !needsDemandFallback });
  const { data: fallbackOrderRaw } = useGetOrderByIdQuery(rawOrderId, { skip: !needsOrderFallback });
  const fallbackDemand = unwrap(fallbackDemandRaw) || null;
  const fallbackOrder = unwrap(fallbackOrderRaw) || null;

  const demandObj = typeof p.demandId === 'object' && p.demandId !== null ? p.demandId : fallbackDemand;
  const orderObj = typeof p.orderId === 'object' && p.orderId !== null ? p.orderId : fallbackOrder;
  const beneficiary =
    (typeof p.beneficiaryId === 'object' && p.beneficiaryId !== null ? p.beneficiaryId : null) ||
    (typeof fallbackDemand?.beneficiaryId === 'object' ? fallbackDemand.beneficiaryId : null) ||
    {};

  const done = p.status === 'SUCCESS' || p.status === 'VERIFIED';
  const isRedirectGateway = ['SBIEPAY', 'NDML'].includes(String(p.provider || '').toUpperCase());
  const selfTx = p.transferDetails?.self || null;
  const loanTx = p.transferDetails?.loan || null;
  const receiptUrl = p.transferDetails?.receiptUrl || '';
  const refunds = Array.isArray(p.refunds) ? p.refunds : [];
  const utrRef = selfTx?.utrNumber || p.utr || p.gatewayTxnId || '';
  const channelLabel = p.method ? paymentMethodLabel(p.method) : p.provider || 'ONLINE';

  const handleVerify = async () => {
    try {
      const out = await reverifyPayment(p._id || p.id).unwrap();
      if (out?.verifyUnavailable || out?.result === 'VERIFY_UNAVAILABLE') {
        setNotice({ tone: 'bad', text: 'Gateway status query is unavailable right now. Payment was not marked settled.' });
      } else {
        setNotice({ tone: 'ok', text: `Gateway verification completed (${out?.status || 'UPDATED'}).` });
      }
      refetch();
    } catch (err) {
      setNotice({ tone: 'bad', text: getErrorMessage(err, 'Failed to verify gateway transaction.') });
    }
  };

  const handleCompleteRefund = async (refundId, status) => {
    const ref = (refundRefs[refundId] || '').trim();
    if (status === 'SUCCESS' && ref.length < 3) {
      setNotice({ tone: 'bad', text: 'Enter the external gateway/bank refund reference before marking refund complete.' });
      return;
    }
    try {
      await completeRefund({ refundId, status, ...(ref ? { gatewayRefundId: ref } : {}) }).unwrap();
      setNotice({ tone: 'ok', text: status === 'SUCCESS' ? 'Refund marked as completed.' : 'Refund marked as failed.' });
      refetch();
    } catch (err) {
      setNotice({ tone: 'bad', text: getErrorMessage(err, 'Could not update refund status.') });
    }
  };

  return (
    <DetailPage
      eyebrow="Payment Dossier"
      title={p.paymentNo || (p._id ? `Payment ${String(p._id).slice(-8)}` : 'Payment')}
      subtitle={`${channelLabel}${utrRef ? ` · Ref: ${utrRef}` : ''}`}
      backTo="/csd/payments"
      backLabel="Back to Payments"
      status={<Badge variant={done ? 'success' : p.status === 'FAILED' ? 'danger' : 'warning'}>{p.status || '—'}</Badge>}
      actions={
        !done && isRedirectGateway && (
          <Button variant="primary" icon={RotateCcw} loading={isVerifying} onClick={handleVerify}>
            Reconcile Now
          </Button>
        )
      }
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Amount Realized', value: formatCurrency(p.amount, 2), tone: done ? 'ok' : 'warn' },
        { label: 'Channel', value: channelLabel, hint: p.provider || undefined },
        { label: 'Transaction Date', value: formatDate(p.paidAt || p.createdAt) },
        { label: 'Reconciliation', value: done ? 'Fully Reconciled' : 'Pending Clearance', tone: done ? 'ok' : 'warn' },
      ]}
    >
      {notice.text && <DetailNote tone={notice.tone}>{notice.text}</DetailNote>}
      <DetailColumns
        main={
          <>
            <DetailSection title="Transaction & Gateway" icon={CreditCard}>
              <DetailFields
                items={[
                  { label: 'Payment No', value: p.paymentNo || p._id, mono: true, strong: true },
                  { label: 'Demand Ref', value: demandObj?.demandNo || p.demandNo || rawDemandId, mono: true },
                  { label: 'Linked Order', value: orderObj?.orderNo || rawOrderId || '—', mono: true },
                  { label: 'Payment Channel', value: channelLabel },
                  { label: 'Provider', value: p.provider, mono: true },
                  { label: 'Gateway Order ID', value: p.gatewayOrderId, mono: true },
                  { label: 'UTR / Gateway Txn ID', value: utrRef || 'Direct Treasury', mono: true },
                  { label: 'Amount', value: formatCurrency(p.amount, 2), strong: true },
                  { label: 'Refunded Amount', value: formatCurrency(p.refundedAmount || 0, 2) },
                  { label: 'Initiated On', value: formatDate(p.initiatedAt || p.createdAt, true) },
                  { label: 'Paid / Settled On', value: p.paidAt ? formatDate(p.paidAt, true) : 'Pending' },
                  { label: 'Verify Attempts', value: String(p.verifyAttempts ?? 0), mono: true },
                ]}
              />
            </DetailSection>

            {(selfTx || loanTx || receiptUrl) && (
              <DetailSection
                title="Direct Bank Transfer Details"
                icon={FileText}
                subtitle={p.transferDetails?.submittedAt ? `Submitted on ${formatDate(p.transferDetails.submittedAt, true)}` : undefined}
              >
                {selfTx && (
                  <DetailFields
                    items={[
                      { label: 'Bank Name', value: selfTx.bankName, strong: true },
                      { label: 'Account Holder', value: selfTx.accountHolder },
                      { label: 'Account Number', value: selfTx.accountNumber, mono: true },
                      { label: 'IFSC Code', value: selfTx.ifsc, mono: true },
                      { label: 'UTR Number', value: selfTx.utrNumber, mono: true },
                      { label: 'Amount Paid', value: formatCurrency(selfTx.amountPaid, 2), strong: true },
                      { label: 'Payment Date', value: formatDate(selfTx.paymentDate) },
                    ]}
                  />
                )}
                {loanTx && (
                  <div style={{ marginTop: 12 }}>
                    <DetailFields
                      items={[
                        { label: 'Loan Bank', value: loanTx.bankName, strong: true },
                        { label: 'Loan Account Holder', value: loanTx.accountHolder },
                        { label: 'Loan Account No', value: loanTx.accountNumber, mono: true },
                        { label: 'Loan IFSC', value: loanTx.ifsc, mono: true },
                        { label: 'Loan UTR', value: loanTx.utrNumber, mono: true },
                        { label: 'Loan Amount Paid', value: formatCurrency(loanTx.amountPaid, 2) },
                      ]}
                    />
                  </div>
                )}
                {p.transferDetails?.remarks && (
                  <div style={{ marginTop: 10 }}>
                    <DetailNote tone="info">{p.transferDetails.remarks}</DetailNote>
                  </div>
                )}
                {receiptUrl && (
                  <div className="dp-doc-list" style={{ marginTop: 12 }}>
                    <a className="dp-doc" href={receiptUrl} target="_blank" rel="noopener noreferrer">
                      <span>Uploaded Bank Transfer Receipt</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </DetailSection>
            )}

            <DetailSection title="Beneficiary" icon={User}>
              <DetailFields
                items={[
                  { label: 'Name', value: beneficiary.name || beneficiary.fullName || p.userId?.name, strong: true },
                  { label: 'Canteen Card ID', value: beneficiary.cardId || beneficiary.serviceNumber, mono: true },
                  { label: 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: 'Service / Organization', value: [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ') },
                  { label: 'Entitlement', value: beneficiary.entitlement || beneficiary.rank },
                  { label: 'Pay Level', value: beneficiary.payLevel || demandObj?.payLevel },
                ]}
              />
            </DetailSection>

            {refunds.length > 0 && (
              <DetailSection title={`Refunds (${refunds.length})`} icon={RotateCcw}>
                <div className="dp-doc-list">
                  {refunds.map((r, idx) => (
                    <div key={r._id || idx} className="dp-doc" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span>
                        <strong>{r.refundNo || 'Refund'}</strong> · {formatCurrency(r.amount, 2)} · {r.reason || ''}
                        {r.gatewayRefundId ? ` · Ref: ${r.gatewayRefundId}` : ''}
                      </span>
                      <div className="row gap-1 align-center">
                        <Badge variant={r.status === 'SUCCESS' ? 'success' : r.status === 'FAILED' ? 'danger' : 'warning'}>{r.status}</Badge>
                        {r.status === 'REQUESTED' && (
                          <>
                            <input
                              type="text"
                              className="form-control"
                              style={{ maxWidth: 180, padding: '2px 8px', fontSize: 12 }}
                              placeholder="Gateway Refund Ref"
                              value={refundRefs[r._id] || ''}
                              onChange={(e) => setRefundRefs((prev) => ({ ...prev, [r._id]: e.target.value }))}
                            />
                            <Button
                              size="sm"
                              variant="primary"
                              loading={isCompletingRefund}
                              onClick={() => handleCompleteRefund(r._id, 'SUCCESS')}
                            >
                              Confirm Refund
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </DetailSection>
            )}
          </>
        }
      />
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 4. SUPPLY ORDER                                                     */
/* ------------------------------------------------------------------ */
export function CsdOrderDetail() {
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetOrderByIdQuery(id);
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  const { data: oems = [] } = useGetOemsQuery();
  const o = unwrap(raw) || {};

  const rawDemandId = typeof o.demandId === 'string' ? o.demandId : o.demandId?._id || '';
  const needsDemandFallback = Boolean(
    rawDemandId && (typeof o.demandId !== 'object' || typeof o.beneficiaryId !== 'object' || typeof o.depotId !== 'object')
  );
  const { data: fallbackDemandRaw } = useGetDemandByIdQuery(rawDemandId, { skip: !needsDemandFallback });
  const fallbackDemand = unwrap(fallbackDemandRaw) || null;

  const demandObj = typeof o.demandId === 'object' && o.demandId !== null ? o.demandId : fallbackDemand;
  const beneficiary =
    (typeof o.beneficiaryId === 'object' && o.beneficiaryId !== null ? o.beneficiaryId : null) ||
    (typeof fallbackDemand?.beneficiaryId === 'object' ? fallbackDemand.beneficiaryId : null) ||
    {};
  const userObj =
    (typeof o.userId === 'object' && o.userId !== null ? o.userId : null) ||
    (typeof fallbackDemand?.userId === 'object' ? fallbackDemand.userId : null) ||
    {};
  const dealer =
    (typeof o.dealerId === 'object' && o.dealerId !== null ? o.dealerId : null) ||
    (typeof fallbackDemand?.dealerId === 'object' ? fallbackDemand.dealerId : null);
  const depot =
    (typeof o.depotId === 'object' && o.depotId !== null ? o.depotId : null) ||
    (typeof fallbackDemand?.depotId === 'object' ? fallbackDemand.depotId : null);
  const urc =
    (typeof o.urcId === 'object' && o.urcId !== null ? o.urcId : null) ||
    (typeof fallbackDemand?.urcId === 'object' ? fallbackDemand.urcId : null);
  const resolvedOem =
    (typeof o.oemId === 'object' && o.oemId !== null ? o.oemId : null) ||
    (o.oemId ? (Array.isArray(oems) ? oems : []).find((x) => String(x._id || x.id) === String(o.oemId)) : null);
  const resolvedZone =
    (typeof o.priceZoneId === 'object' && o.priceZoneId !== null ? o.priceZoneId : null) ||
    (o.priceZoneId ? (Array.isArray(priceZones) ? priceZones : []).find((z) => String(z._id || z.id) === String(o.priceZoneId)) : null);
  const paymentObj =
    (typeof o.paymentId === 'object' && o.paymentId !== null ? o.paymentId : null) ||
    (Array.isArray(fallbackDemand?.payments) ? fallbackDemand.payments[0] : null);

  const item = o.items?.[0] || {};
  const tone = ['DELIVERED', 'COMPLETED'].includes(o.status) ? 'success' : ['IN_TRANSIT', 'DISPATCHED'].includes(o.status) ? 'brand' : 'warning';
  const applicantName = beneficiary.name || beneficiary.fullName || userObj.name || o.beneficiaryName;
  const cardOrService = beneficiary.cardId || beneficiary.serviceNumber || o.serviceNumber;
  const deliveryAddr = o.delivery?.address || fallbackDemand?.deliveryAddress || {};
  const deliveryText = [deliveryAddr.address, deliveryAddr.city, deliveryAddr.state, deliveryAddr.pinCode].filter(Boolean).join(', ');
  const history = Array.isArray(o.statusHistory) ? o.statusHistory : [];

  return (
    <DetailPage
      eyebrow="Supply Order Dossier"
      title={o.orderNo || (o._id ? `Order ${String(o._id).slice(-8)}` : 'Supply Order')}
      subtitle={`${item.name || o.productName || 'AFD Item'}${applicantName ? ` · ${applicantName}` : ''}`}
      backTo="/csd/orders"
      backLabel="Back to Supply Orders"
      status={<Badge variant={tone}>{String(o.status || '—').replace(/_/g, ' ')}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Total Sanction Value', value: formatCurrency(o.amount || o.totalAmount || o.csdPrice, 2), tone: 'ok' },
        {
          label: 'Demand',
          value: demandObj?.demandNo || o.demandNo || rawDemandId || 'N/A',
          hint: demandObj?.supplyOrderNo ? `SO: ${demandObj.supplyOrderNo}` : undefined,
        },
        { label: 'Date Issued', value: formatDate(o.createdAt) },
        { label: 'SKU', value: item.sku || o.sku || 'N/A', hint: `Qty: ${item.quantity || 1}` },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title="Order Items" icon={Truck}>
              <DetailFields
                items={[
                  { label: 'Item', value: item.name || o.productName || 'AFD Item', strong: true },
                  { label: 'SKU', value: item.sku || o.sku, mono: true },
                  { label: 'Quantity', value: `${item.quantity || 1} Unit(s)` },
                  { label: 'Unit Price', value: formatCurrency(item.unitPrice ?? o.amount, 2) },
                  { label: 'Tax Amount', value: formatCurrency(item.taxAmount ?? 0, 2) },
                  { label: 'Order Amount', value: formatCurrency(o.amount || o.totalAmount || o.csdPrice, 2), strong: true },
                  { label: 'Order No', value: o.orderNo || o.id, mono: true },
                  { label: 'Linked Demand', value: demandObj?.demandNo || o.demandNo || rawDemandId, mono: true },
                ]}
              />
            </DetailSection>

            <DetailSection title="Beneficiary" icon={User}>
              <DetailFields
                items={[
                  { label: 'Name', value: applicantName, strong: true },
                  { label: 'Canteen Card ID', value: cardOrService, mono: true },
                  { label: 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: 'Service / Organization', value: [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ') },
                  { label: 'Entitlement', value: beneficiary.entitlement || beneficiary.rank },
                  { label: 'Pay Level', value: beneficiary.payLevel || demandObj?.payLevel },
                ]}
              />
            </DetailSection>

            <DetailSection title="Allocation & Delivery" icon={Warehouse}>
              <DetailFields
                items={[
                  { label: 'Supply Order No', value: demandObj?.supplyOrderNo, mono: true },
                  {
                    label: 'OEM / Manufacturer',
                    value: resolvedOem
                      ? `${resolvedOem.name}${resolvedOem.code ? ` (${resolvedOem.code})` : ''}`
                      : typeof o.oemId === 'string'
                        ? o.oemId
                        : '—',
                  },
                  {
                    label: 'Commercial Dealer',
                    value: dealer?.name ? `${dealer.name}${dealer.code ? ` (${dealer.code})` : ''}` : o.dealer,
                    strong: true,
                  },
                  {
                    label: 'Allocated Depot',
                    value: depot?.name ? `${depot.name}${depot.code ? ` (${depot.code})` : ''}` : o.depot,
                  },
                  {
                    label: 'Station URC',
                    value: urc?.name ? `${urc.name}${urc.code ? ` (${urc.code})` : ''}` : '—',
                  },
                  {
                    label: 'Price Zone',
                    value: resolvedZone
                      ? `${resolvedZone.name || resolvedZone.code}${resolvedZone.code && resolvedZone.name !== resolvedZone.code ? ` (${resolvedZone.code})` : ''}`
                      : fallbackDemand?.priceZone || '—',
                  },
                  { label: 'Delivery Mobile', value: deliveryAddr.mobile, mono: true },
                  { label: 'Tracking / Chassis No', value: o.delivery?.chassisNo || o.delivery?.trackingNo, mono: true },
                  { label: 'Engine / Invoice No', value: [o.delivery?.engineNo, o.delivery?.invoiceNo].filter(Boolean).join(' · '), mono: true },
                  { label: 'Delivery Address', value: deliveryText, wide: true },
                ]}
              />
            </DetailSection>

            {(paymentObj || o.paymentId) && (
              <DetailSection title="Payment Reference" icon={CreditCard}>
                <DetailFields
                  items={[
                    { label: 'Payment No', value: paymentObj?.paymentNo || (typeof o.paymentId === 'string' ? o.paymentId : ''), mono: true },
                    { label: 'UTR / Gateway Txn ID', value: paymentObj?.gatewayTxnId, mono: true },
                    { label: 'Method', value: paymentObj?.method || paymentObj?.provider },
                    { label: 'Status', value: paymentObj?.status ? <Badge variant={paymentObj.status === 'SUCCESS' ? 'success' : 'warning'}>{paymentObj.status}</Badge> : '—' },
                    { label: 'Paid Amount', value: paymentObj?.amount != null ? formatCurrency(paymentObj.amount, 2) : '—', strong: true },
                    { label: 'Paid On', value: paymentObj?.paidAt ? formatDate(paymentObj.paidAt, true) : '—' },
                  ]}
                />
              </DetailSection>
            )}
          </>
        }
        side={
          history.length > 0 && (
            <DetailSection title="Order Status History" icon={Clock}>
              <ol className="dp-steps">
                {history.map((h, i) => (
                  <li key={i} className="dp-step is-done">
                    <span className="dp-step-dot">✓</span>
                    <div>
                      <div className="dp-step-label">{String(h.to || h.status || '—').replace(/_/g, ' ')}</div>
                      <div className="dp-step-note">
                        {formatDate(h.at || h.date || h.createdAt, true)}
                        {h.note || h.remarks ? ` · ${h.note || h.remarks}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </DetailSection>
          )
        }
      />
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 5. SUPPORT TICKET                                                   */
/* ------------------------------------------------------------------ */
export function CsdTicketDetail() {
  const { id } = useParams();
  const { data: raw, isLoading, isError, refetch } = useGetTicketByIdQuery(id);
  const [updateStatus, { isLoading: isUpdating }] = useUpdateTicketStatusMutation();
  const [addMessage, { isLoading: isMessaging }] = useAddTicketMessageMutation();
  const t = unwrap(raw) || {};

  const [actionStatus, setActionStatus] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [replyText, setReplyText] = useState('');
  const [toast, setToast] = useState('');

  const currentStatus = actionStatus || t.status || 'ASSIGNED';
  const messages = Array.isArray(t.messages) ? t.messages : [];

  const handleUpdateStatus = async () => {
    try {
      await updateStatus({
        id: t._id || id,
        status: currentStatus,
        resolutionSummary: currentStatus === 'RESOLVED' ? resolutionSummary : undefined,
        note: `Status updated to ${currentStatus} by Directorate Official`,
      }).unwrap();
      setToast(`Ticket status updated to ${currentStatus}.`);
      setResolutionSummary('');
      refetch();
    } catch (err) {
      alert(err?.data?.message || 'Failed to update status');
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    try {
      await addMessage({ id: t._id || id, text: replyText.trim(), internal: false }).unwrap();
      setReplyText('');
      setToast('Official reply posted successfully.');
      refetch();
    } catch (err) {
      alert(err?.data?.message || 'Failed to post reply');
    }
  };

  return (
    <DetailPage
      eyebrow="Support Ticket"
      title={t.ticketNo || 'Ticket'}
      subtitle={t.subject}
      backTo="/csd/support"
      backLabel="Back to Support Tickets"
      status={<Badge variant={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'success' : 'warning'}>{t.status || '—'}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: 'Complainant', value: t.requester?.name || 'N/A' },
        { label: 'Contact', value: t.requester?.mobile || t.requester?.email || 'N/A' },
        { label: 'Category', value: t.category || '—' },
        { label: 'Logged On', value: formatDate(t.createdAt) },
      ]}
    >
      {notice.text && <DetailNote tone={notice.tone}>{notice.text}</DetailNote>}
      <DetailColumns
        main={
          <>
            <DetailSection title={t.subject || 'Complaint'} icon={FileText}>
              <p className="pre-wrap" style={{ margin: 0, lineHeight: 1.6 }}>{t.description || 'No description provided.'}</p>
            </DetailSection>

            <DetailSection title="Conversation" icon={MessageSquare} subtitle="Official communications with the complainant">
              {messages.length > 0 && (
                <div className="dp-thread">
                  {messages.map((m, i) => (
                    <div key={m._id || i} className="dp-msg">
                      <b>
                        {m.senderName || m.by || m.sender?.name || 'Officer'} · {formatDate(m.createdAt, true)}
                        {m.internal ? ' · Internal note' : ''}
                      </b>
                      {m.text || m.message}
                    </div>
                  ))}
                </div>
              )}
              <div className="dp-form-row">
                <label htmlFor="tk-reply">Post Official Communication</label>
                <textarea
                  id="tk-reply"
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type reply to complainant..."
                  className="form-control"
                />
              </div>
              <Button size="sm" variant="outline" icon={MessageSquare} loading={isMessaging} disabled={!replyText.trim()} onClick={handleSendReply}>
                Post Official Reply
              </Button>
            </DetailSection>
          </>
        }
        side={
          <DetailSection title="Resolution & Stage Update" icon={CheckCircle2}>
            <div className="dp-form-row">
              <label htmlFor="tk-status">Target Status</label>
              <select id="tk-status" value={currentStatus} onChange={(e) => setActionStatus(e.target.value)} className="form-control">
                {['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {currentStatus === 'RESOLVED' && (
              <div className="dp-form-row">
                <label htmlFor="tk-res">Resolution Summary (mandatory)</label>
                <textarea
                  id="tk-res"
                  rows={3}
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                  placeholder="Enter precise resolution notes and action taken..."
                  className="form-control"
                />
              </div>
            )}
            <Button size="sm" variant="primary" loading={isUpdating} onClick={handleUpdateStatus}>
              Apply Status Update
            </Button>
          </DetailSection>
        }
      />
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 6. OFFICIAL USER                                                    */
/* ------------------------------------------------------------------ */
export function CsdUserDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data, isLoading, refetch } = useGetUsersQuery({});
  const [updateUserStatus, { isLoading: isToggling }] = useUpdateUserStatusMutation();
  const [toast, setToast] = useState('');

  const raw = asList(data).find((x) => idOf(x) === String(id));
  const u = raw
    ? {
        id: idOf(raw),
        name: raw.name || 'Official User',
        username: raw.username || raw.email || 'N/A',
        email: raw.email || 'N/A',
        phone: raw.mobile || raw.phone || 'N/A',
        role: raw.role,
        depot: raw.depotId?.name || (typeof raw.depotId === 'string' ? raw.depotId : null),
        department: raw.department,
        status: raw.status === 'ACTIVE' || raw.status === 'Active' ? 'Active' : 'Inactive',
        createdAt: raw.createdAt,
      }
    : state?.row || null;

  const toggle = async () => {
    try {
      await updateUserStatus({ id: u.id, status: u.status === 'Active' ? 'INACTIVE' : 'ACTIVE' }).unwrap();
      setToast(`User ${u.name} status updated.`);
      refetch();
    } catch (err) {
      alert(err?.data?.message || err.message || 'Failed to update user status');
    }
  };

  return (
    <DetailPage
      eyebrow="User Dossier"
      title={u?.name || 'User'}
      subtitle={`ID: ${u?.id || '—'} · Role: ${ROLE_LABELS[u?.role] || u?.role || '—'}`}
      backTo="/csd/users"
      backLabel="Back to Users"
      status={u && <StatusBadge status={u.status} />}
      actions={
        u && (
          <Button variant="outline" loading={isToggling} onClick={toggle}>
            {u.status === 'Active' ? 'Deactivate' : 'Activate'}
          </Button>
        )
      }
      loading={isLoading && !u}
      error={!isLoading && !u}
      onRetry={refetch}
    >
      {notice.text && <DetailNote tone={notice.tone}>{notice.text}</DetailNote>}
      {u && (
        <DetailColumns
          main={
            <DetailSection title="Account Details" icon={User}>
              <DetailFields
                items={[
                  { label: 'User ID', value: u.id, mono: true },
                  { label: 'Username', value: u.username, mono: true },
                  { label: 'Role Authority', value: ROLE_LABELS[u.role] || u.role, strong: true },
                  { label: 'Account Status', value: <StatusBadge status={u.status} /> },
                  { label: 'Email', value: u.email },
                  { label: 'Phone', value: u.phone },
                  { label: 'Assigned Depot / Unit', value: u.depot || u.department || 'National HQ' },
                  { label: 'Created On', value: formatDate(u.createdAt) },
                ]}
              />
            </DetailSection>
          }
        />
      )}
    </DetailPage>
  );
}

/* ------------------------------------------------------------------ */
/* 7-10. ORGANISATIONS (OEM / Dealer / Depot / URC)                    */
/* ------------------------------------------------------------------ */
function OrgDetail({ kind, useQuery, listPath, editBase, eyebrow, buildFields, parentLabel, parentValue, buildSummary }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: raw, isLoading, isError, refetch } = useQuery(id);
  const o = unwrap(raw) || {};
  const location = [o.city, o.state].filter(Boolean).join(', ');
  const isActive = o.active ?? o.status === 'ACTIVE';
  const built = buildFields(o);
  const subtitleParts = [
    `Code: ${o.code || '—'}`,
    o.legalName && o.legalName !== o.name ? o.legalName : '',
    parentValue(o) ? `${parentLabel}: ${parentValue(o)}` : '',
  ].filter(Boolean);
  const summaryItems = buildSummary
    ? buildSummary(o, { location, isActive })
    : [
        { label: 'Code', value: o.code || '—' },
        { label: 'Location', value: location || '—' },
        { label: 'Contact Person', value: o.person || o.contactPerson?.name || (typeof o.contactPerson === 'string' ? o.contactPerson : '') || '—' },
        { label: 'Status', value: isActive ? 'Active' : 'Inactive', tone: isActive ? 'ok' : 'bad' },
      ];

  return (
    <DetailPage
      eyebrow={eyebrow}
      title={o.name || kind}
      subtitle={subtitleParts.join(' · ')}
      backTo={listPath}
      backLabel={`Back to ${kind}s`}
      status={<ActiveBadge active={isActive} />}
      actions={
        <Button variant="outline" icon={Edit2} onClick={() => navigate(`${editBase}/${o._id || o.id || id}/edit`)}>
          Edit {kind}
        </Button>
      }
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={summaryItems}
    >
      <DetailColumns
        main={
          <>
            {Array.isArray(built.corporate) && built.corporate.length > 0 && (
              <DetailSection title={built.corporateTitle || 'Corporate Identity'} icon={Building2}>
                <DetailFields items={built.corporate} />
              </DetailSection>
            )}
            <DetailSection title="Contact Details" icon={Phone}>
              <DetailFields items={built.contact} />
            </DetailSection>
            <DetailSection title="Location" icon={MapPin}>
              <DetailFields
                items={[
                  { label: 'City', value: o.city },
                  { label: 'State', value: o.state },
                  { label: 'Pincode', value: o.pincode, mono: true },
                  { label: 'Address', value: o.address, wide: true },
                ]}
              />
            </DetailSection>
          </>
        }
        side={
          built.identity.length > 0 && (
            <DetailSection title="Registration & Audit" icon={Building2}>
              <DetailFields columns={1} items={built.identity} />
            </DetailSection>
          )
        }
      />
    </DetailPage>
  );
}

const formatOemCategories = (o, categories = []) => {
  const byId = new Map((Array.isArray(categories) ? categories : []).map((c) => [String(c._id || c.id), c.name || c.code]));
  const fromIds = Array.isArray(o?.categoryIds)
    ? o.categoryIds
        .map((c) => (typeof c === 'object' ? c?.name || c?.code : byId.get(String(c)) || ''))
        .filter(Boolean)
    : [];
  if (fromIds.length) return fromIds.join(', ');
  return o?.category || '';
};

const approvalTone = (status) => {
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'danger';
  return 'warning';
};

export function CsdOemDetail() {
  const { data: categories = [] } = useGetCategoriesQuery();
  return (
    <OrgDetail
      kind="OEM"
      eyebrow="OEM Profile"
      useQuery={useGetOemByIdQuery}
      listPath="/csd/oems"
      editBase="/csd/oems"
      parentLabel="GSTIN"
      parentValue={(o) => o.gstin || o.gstNumber}
      buildSummary={(o, { location, isActive }) => [
        { label: 'Code', value: o.code || '—' },
        { label: 'Category', value: formatOemCategories(o, categories) || '—' },
        { label: 'Location', value: location || '—' },
        {
          label: 'Status',
          value: isActive ? 'Active' : 'Inactive',
          hint: o.approvalStatus ? `Empanelment: ${o.approvalStatus}` : undefined,
          tone: isActive ? 'ok' : 'bad',
        },
      ]}
      buildFields={(o) => {
        const contactName = o.person || o.contactPerson?.name || (typeof o.contactPerson === 'string' ? o.contactPerson : '');
        const contactPhone = o.phone || o.contactPerson?.phone || '';
        const contactEmail = o.email || o.contactPerson?.email || '';
        const categoryText = formatOemCategories(o, categories);
        const approvalStatus = o.approvalStatus || 'APPROVED';
        const portalStatus = o.status || (o.active ? 'ACTIVE' : 'INACTIVE');

        return {
          corporate: [
            { label: 'Registered Name', value: o.name, strong: true },
            { label: 'Legal Name', value: o.legalName || o.name },
            { label: 'Short Name', value: o.shortName || o.code },
            { label: 'Categories', value: categoryText },
            { label: 'Approval Status', value: <Badge variant={approvalTone(approvalStatus)}>{approvalStatus}</Badge> },
            { label: 'Portal Status', value: portalStatus, mono: true },
          ],
          contact: [
            { label: 'Contact Person', value: contactName },
            { label: 'Primary Phone', value: contactPhone, mono: true },
            { label: 'Alternate Phone', value: o.alternatePhone, mono: true },
            { label: 'Official Email', value: contactEmail },
          ],
          identity: [
            { label: 'CSD Code', value: o.code, mono: true },
            { label: 'Vendor Code', value: o.vendorCode, mono: true },
            { label: 'Firm Code', value: o.firmCode, mono: true },
            { label: 'GSTIN', value: o.gstin || o.gstNumber, mono: true },
            { label: 'PAN Number', value: o.panNumber, mono: true },
            { label: 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: 'Created On', value: formatDate(o.createdAt, true) },
            { label: 'Last Updated', value: formatDate(o.updatedAt, true) },
          ],
        };
      }}
    />
  );
}

export function CsdDealerDetail() {
  return (
    <OrgDetail
      kind="Dealer"
      eyebrow="Dealership Profile"
      useQuery={useGetDealerByIdQuery}
      listPath="/csd/dealers"
      editBase="/csd/dealers"
      parentLabel="OEM"
      parentValue={(o) => o.oemId?.name}
      buildFields={(o) => ({
        contact: [
          { label: 'Contact Person', value: o.person },
          { label: 'Phone', value: o.phone },
          { label: 'Email', value: o.email },
        ],
        identity: [
          { label: 'Dealer Code', value: o.code, mono: true },
          { label: 'Authorised OEM', value: o.oemId?.name || 'Authorized OEM' },
        ],
      })}
    />
  );
}

const formatDepotUrcs = (o, allUrcs = []) => {
  const byId = new Map((Array.isArray(allUrcs) ? allUrcs : []).map((u) => [String(u._id || u.id), u]));
  const list = Array.isArray(o?.urcIds) ? o.urcIds : [];
  return list
    .map((u) => {
      const obj = typeof u === 'object' ? u : byId.get(String(u));
      if (!obj) return '';
      return [obj.name, obj.code ? `(${obj.code})` : ''].filter(Boolean).join(' ');
    })
    .filter(Boolean);
};

export function CsdDepotDetail() {
  const { data: allUrcs = [] } = useGetUrcsQuery();
  return (
    <OrgDetail
      kind="Depot"
      eyebrow="Regional Depot Profile"
      useQuery={useGetDepotByIdQuery}
      listPath="/csd/depots"
      editBase="/csd/depots"
      parentLabel="Price Zone"
      parentValue={(o) => o.priceZoneId?.name || o.priceZoneId?.code}
      buildSummary={(o, { location, isActive }) => {
        const urcCount = Array.isArray(o.urcIds) ? o.urcIds.length : 0;
        const pz = o.priceZoneId && typeof o.priceZoneId === 'object' ? o.priceZoneId : null;
        return [
          { label: 'Code', value: o.code || '—' },
          { label: 'Price Zone', value: pz?.name || pz?.code || '—', hint: pz?.code && pz?.name !== pz?.code ? pz.code : undefined },
          { label: 'Location', value: location || o.state || '—', hint: `${urcCount} Attached URC${urcCount === 1 ? '' : 's'}` },
          { label: 'Status', value: isActive ? 'Active' : 'Inactive', tone: isActive ? 'ok' : 'bad' },
        ];
      }}
      buildFields={(o) => {
        const pz = o.priceZoneId && typeof o.priceZoneId === 'object' ? o.priceZoneId : null;
        const statesList = Array.isArray(o.states) && o.states.length ? o.states : (o.state ? [o.state] : []);
        const urcNames = formatDepotUrcs(o, allUrcs);
        const urcCount = Array.isArray(o.urcIds) ? o.urcIds.length : 0;

        return {
          corporateTitle: 'Jurisdiction & URC Mapping',
          corporate: [
            { label: 'Price Zone', value: pz?.name || '—', strong: true },
            { label: 'Price Zone Code', value: pz?.code, mono: true },
            { label: 'Covered States', value: statesList.join(', ') || o.state },
            { label: 'Zone Status', value: pz ? <ActiveBadge active={pz.active} /> : '—' },
            { label: `Attached URCs (${urcCount})`, value: urcNames.length ? urcNames.join(', ') : (urcCount ? `${urcCount} URC(s)` : ''), wide: true },
          ],
          contact: [
            { label: 'Officer-in-Charge', value: o.person || o.userId?.name },
            { label: 'Phone', value: o.phone || o.userId?.mobile, mono: true },
            { label: 'Email', value: o.email || o.userId?.email },
          ],
          identity: [
            { label: 'Depot Code', value: o.code, mono: true },
            { label: 'Price Zone Code', value: pz?.code, mono: true },
            { label: 'Attached URCs', value: String(urcCount), mono: true },
            { label: 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: 'Created On', value: formatDate(o.createdAt, true) },
            { label: 'Last Updated', value: formatDate(o.updatedAt, true) },
          ],
        };
      }}
    />
  );
}

const resolveUrcPriceZone = (depot, priceZones = []) => {
  const raw = depot?.priceZoneId;
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  return (Array.isArray(priceZones) ? priceZones : []).find((z) => String(z._id || z.id) === String(raw)) || null;
};

export function CsdUrcDetail() {
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  return (
    <OrgDetail
      kind="URC"
      eyebrow="URC Station Profile"
      useQuery={useGetUrcByIdQuery}
      listPath="/csd/urcs"
      editBase="/csd/urcs"
      parentLabel="Parent Depot"
      parentValue={(o) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        if (!depot?.name) return depot?.code || '';
        return depot.code ? `${depot.name} (${depot.code})` : depot.name;
      }}
      buildSummary={(o, { location, isActive }) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        const zone = resolveUrcPriceZone(depot, priceZones);
        return [
          { label: 'Code', value: o.code || '—' },
          { label: 'Parent Depot', value: depot?.name || '—', hint: depot?.code || undefined },
          {
            label: 'Location',
            value: location || o.state || '—',
            hint: zone?.name ? `Price Zone: ${zone.name}` : undefined,
          },
          { label: 'Status', value: isActive ? 'Active' : 'Inactive', tone: isActive ? 'ok' : 'bad' },
        ];
      }}
      buildFields={(o) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        const zone = resolveUrcPriceZone(depot, priceZones);
        const depotLocation = [depot?.city, depot?.state].filter(Boolean).join(', ');

        return {
          corporateTitle: 'Depot & Price Zone Mapping',
          corporate: [
            { label: 'Parent Depot', value: depot?.name || '—', strong: true },
            { label: 'Depot Code', value: depot?.code, mono: true },
            { label: 'Depot Location', value: depotLocation },
            { label: 'Depot Status', value: depot ? <ActiveBadge active={depot.active} /> : '—' },
            {
              label: 'Price Zone',
              value: zone ? `${zone.name || zone.code}${zone.code && zone.name !== zone.code ? ` (${zone.code})` : ''}` : '—',
              wide: true,
            },
          ],
          contact: [
            { label: 'Officer-in-Charge', value: o.person || o.userId?.name },
            { label: 'Phone', value: o.phone || o.userId?.mobile, mono: true },
            { label: 'Email', value: o.email || o.userId?.email },
          ],
          identity: [
            { label: 'URC Code', value: o.code, mono: true },
            { label: 'Parent Depot', value: depot?.name || 'Attached Depot' },
            { label: 'Depot Code', value: depot?.code, mono: true },
            { label: 'Price Zone Code', value: zone?.code, mono: true },
            { label: 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: 'Created On', value: formatDate(o.createdAt, true) },
            { label: 'Last Updated', value: formatDate(o.updatedAt, true) },
          ],
        };
      }}
    />
  );
}
