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
import { useTranslation } from '../../i18n/index.js';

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

const ActiveBadge = ({ active }) => {
  const { isHindi } = useTranslation();
  return <Badge variant={active ? 'success' : 'danger'}>{active ? (isHindi ? 'सक्रिय' : 'ACTIVE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}</Badge>;
};

/* ------------------------------------------------------------------ */
/* 1. DEMAND                                                           */
/* ------------------------------------------------------------------ */
export function CsdDemandDetail() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const { pathname } = useLocation();
  const listPath = pathname.startsWith('/admin') ? '/admin/demands' : '/csd/demands';
  const { data: raw, isLoading, isError, refetch } = useGetDemandByIdQuery(id);
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  const { data: oems = [] } = useGetOemsQuery();
  const d = unwrap(raw) || {};

  const beneficiary = d.beneficiaryId || {};
  const applicantName = beneficiary.name || beneficiary.fullName || d.userId?.name || (isHindi ? 'आवेदक' : 'Applicant');
  const cardOrServiceNo = beneficiary.cardId || beneficiary.serviceNumber || '';
  const serviceOrg = [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ');
  const entitlementLabel = beneficiary.entitlement || beneficiary.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces');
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
      { label: isHindi ? 'लाभार्थी द्वारा मांग दर्ज की गई' : 'Indent raised by beneficiary', done: true, note: formatDate(d.createdAt, true) },
      { label: isHindi ? 'डिपो द्वारा जांच एवं अनुमोदन' : 'Scrutinised & approved by depot', done: !['CREATED'].includes(st) && !terminal },
      { label: isHindi ? 'भुगतान किया गया' : 'Payment made', done: ['PAID', 'PENDING_VERIFICATION'].includes(pay) },
      { label: isHindi ? 'डिपो पर भुगतान सत्यापित' : 'Payment verified at depot', done: ['PROCESSING', 'SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(st) && pay === 'PAID' },
      { label: isHindi ? 'यूआरसी को आपूर्ति आदेश जारी' : 'Supply order issued to URC', done: ['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(st), note: d.supplyOrderIssuedAt ? formatDate(d.supplyOrderIssuedAt, true) : undefined },
      { label: isHindi ? 'डिलीवरी पूर्ण' : 'Delivery completed', done: st === 'COMPLETED', note: d.completedAt ? formatDate(d.completedAt, true) : undefined },
    ];
  }, [d, isHindi]);

  const firstPending = stages.findIndex((s) => !s.done);
  const docs = Array.isArray(d.documents) ? d.documents : [];
  const payments = Array.isArray(d.payments) ? d.payments : [];
  const history = Array.isArray(d.statusHistory) ? d.statusHistory : [];
  const pd = d.paymentDetails || null;
  const soDocs = d.supplyOrderDocs || null;
  const supplyDocLinks = [
    soDocs?.officialReceiptUrl ? { label: isHindi ? 'आधिकारिक रसीद' : 'Official Receipt', url: soDocs.officialReceiptUrl } : null,
    soDocs?.supplyOrderUrl ? { label: isHindi ? 'आपूर्ति आदेश' : 'Supply Order', url: soDocs.supplyOrderUrl } : null,
    soDocs?.authorityLetterUrl ? { label: isHindi ? 'प्राधिकार पत्र' : 'Authority Letter', url: soDocs.authorityLetterUrl } : null,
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
      eyebrow={isHindi ? 'एएफडी मांग इंडेंट' : 'AFD Demand Indent'}
      title={d.demandNo || (isHindi ? 'मांग' : 'Demand')}
      subtitle={`${d.productSnapshot?.name || d.productId?.name || (isHindi ? 'एएफडी वस्तु' : 'AFD Item')} · ${applicantName}${d.supplyOrderNo ? ` · SO: ${d.supplyOrderNo}` : ''}`}
      backTo={listPath}
      backLabel={isHindi ? 'मांगों पर वापस जाएं' : 'Back to Demands'}
      status={<Badge variant={demandTone(d.status)}>{prettyStatus(d.status)}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'स्वीकृत राशि' : 'Sanction Amount', value: formatCurrency(d.totalAmount, 2), tone: 'ok' },
        { label: isHindi ? 'भुगतान' : 'Payment', value: d.paymentStatus || 'UNPAID', hint: d.paymentMethod ? paymentMethodLabel(d.paymentMethod) : undefined, tone: d.paymentStatus === 'PAID' ? 'ok' : 'warn' },
        { label: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot', value: d.depotId?.name || '—', hint: d.depotId?.code || undefined },
        { label: isHindi ? 'दर्ज दिनांक' : 'Raised On', value: formatDate(d.createdAt), hint: d.supplyOrderNo ? `SO: ${d.supplyOrderNo}` : undefined },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title={isHindi ? 'लाभार्थी' : 'Beneficiary'} icon={User} subtitle={isHindi ? 'यह मांग दर्ज करने वाला व्यक्ति' : 'Person who raised this indent'}>
              <DetailFields
                items={[
                  { label: isHindi ? 'आवेदक' : 'Applicant', value: applicantName, strong: true },
                  { label: isHindi ? 'कैंटीन कार्ड आईडी' : 'Canteen Card ID', value: cardOrServiceNo, mono: true },
                  { label: isHindi ? 'चिप संख्या' : 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: isHindi ? 'सेवा / संगठन' : 'Service / Organization', value: serviceOrg },
                  { label: isHindi ? 'पात्रता' : 'Entitlement', value: entitlementLabel },
                  { label: isHindi ? 'वेतन स्तर (मांग / प्रोफ़ाइल)' : 'Pay Level (Demand / Profile)', value: payLevelText },
                  { label: isHindi ? 'पैन (PAN)' : 'PAN', value: beneficiary.pan, mono: true },
                  {
                    label: isHindi ? 'सत्यापन स्थिति' : 'Verification Status',
                    value: beneficiary.verificationStatus ? (
                      <Badge variant={['VERIFIED', 'APPROVED'].includes(beneficiary.verificationStatus) ? 'success' : 'warning'}>
                        {beneficiary.verificationStatus}
                      </Badge>
                    ) : '—',
                  },
                  { label: isHindi ? 'वर्तमान स्थिति' : 'Current Status', value: <Badge variant={demandTone(d.status)}>{prettyStatus(d.status)}</Badge> },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? 'उत्पाद एवं मूल्य निर्धारण' : 'Product & Pricing'} icon={Package}>
              <DetailFields
                items={[
                  { label: isHindi ? 'उत्पाद' : 'Product', value: d.productSnapshot?.name || d.productId?.name, strong: true },
                  { label: isHindi ? 'SKU / इंडेक्स सं.' : 'SKU / Index No', value: d.productSnapshot?.sku || d.productId?.sku, mono: true },
                  { label: isHindi ? 'चयनित रंग' : 'Selected Colour', value: d.selectedColor || (isHindi ? 'मानक' : 'Standard') },
                  { label: isHindi ? 'मात्रा' : 'Quantity', value: isHindi ? `${d.quantity || 1} इकाई` : `${d.quantity || 1} Unit(s)` },
                  { label: isHindi ? 'HSN कोड' : 'HSN Code', value: d.productId?.attributes?.hsnCode, mono: true },
                  {
                    label: isHindi ? 'मूल्य क्षेत्र (Price Zone)' : 'Price Zone',
                    value: resolvedZone
                      ? `${resolvedZone.name || resolvedZone.code}${resolvedZone.code && resolvedZone.name !== resolvedZone.code ? ` (${resolvedZone.code})` : ''}`
                      : d.priceZone || d.state || '—',
                  },
                  { label: isHindi ? 'मूल्य स्रोत' : 'Price Source', value: d.productSnapshot?.priceSource },
                  { label: isHindi ? 'इकाई / डीलर मूल्य' : 'Unit / Dealer Price', value: formatCurrency(d.unitPrice ?? d.productSnapshot?.price, 2) },
                  ...(d.priceBreakup
                    ? [
                        { label: isHindi ? 'SKU-ज़ोन कोड' : 'SKU-Zone Code', value: d.priceBreakup.skuZoneCode, mono: true },
                        { label: isHindi ? 'कर वर्ग' : 'Tax Class', value: d.priceBreakup.taxClass },
                        { label: isHindi ? 'उप-योग' : 'Subtotal', value: formatCurrency(d.priceBreakup.subtotal, 2) },
                        {
                          label: `GST (${d.priceBreakup.gstPercent ?? 0}%)`,
                          value: `CGST ${formatCurrency(d.priceBreakup.cgst, 2)} + SGST ${formatCurrency(d.priceBreakup.sgst, 2)}`,
                        },
                        {
                          label: isHindi ? `आनुषंगिक (${d.priceBreakup.incidentalPercent ?? 0}%)` : `Incidental (${d.priceBreakup.incidentalPercent ?? 0}%)`,
                          value: formatCurrency(d.priceBreakup.incidental, 2),
                        },
                        { label: 'TCS', value: formatCurrency(d.priceBreakup.tcs, 2) },
                      ]
                    : []),
                  { label: isHindi ? 'अंतिम देय राशि' : 'Final Payable', value: formatCurrency(d.totalAmount, 2), strong: true },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? 'परिचालन एवं वाणिज्यिक आवंटन' : 'Operational & Commercial Allocation'} icon={Warehouse}>
              <DetailFields
                items={[
                  { label: isHindi ? 'आपूर्ति आदेश सं.' : 'Supply Order No', value: d.supplyOrderNo || (isHindi ? 'अभी जारी नहीं' : 'Not issued yet'), mono: true, strong: Boolean(d.supplyOrderNo) },
                  {
                    label: isHindi ? 'OEM / निर्माता' : 'OEM / Manufacturer',
                    value: resolvedOem
                      ? `${resolvedOem.name}${resolvedOem.code ? ` (${resolvedOem.code})` : ''}`
                      : typeof d.oemId === 'string'
                        ? d.oemId
                        : '—',
                  },
                  {
                    label: isHindi ? 'वाणिज्यिक डीलर' : 'Commercial Dealer',
                    value: d.dealerId?.name ? `${d.dealerId.name}${d.dealerId.code ? ` (${d.dealerId.code})` : ''}` : '—',
                    strong: true,
                  },
                  { label: isHindi ? 'डीलर स्थान' : 'Dealer Location', value: [d.dealerId?.city, d.dealerId?.state].filter(Boolean).join(', ') },
                  {
                    label: isHindi ? 'क्षेत्रीय डिपो' : 'Regional Depot',
                    value: d.depotId?.name ? `${d.depotId.name}${d.depotId.code ? ` (${d.depotId.code})` : ''}` : '—',
                  },
                  {
                    label: isHindi ? 'स्टेशन यूआरसी' : 'Station URC',
                    value: d.urcId?.name ? `${d.urcId.name}${d.urcId.code ? ` (${d.urcId.code})` : ''}` : '—',
                  },
                  { label: isHindi ? 'डिलीवरी मोबाइल' : 'Delivery Mobile', value: d.deliveryAddress?.mobile, mono: true },
                  {
                    label: isHindi ? 'पात्रता जांच' : 'Eligibility Check',
                    value: d.eligibility
                      ? `${d.eligibility.eligible ? (isHindi ? 'पात्र' : 'Eligible') : (isHindi ? 'अपात्र' : 'Ineligible')}${d.eligibility.reason ? ` (${d.eligibility.reason})` : ''}`
                      : '—',
                  },
                  {
                    label: isHindi ? 'ऋण विवरण' : 'Loan Details',
                    value: d.loan?.isLoan ? `${formatCurrency(d.loan.loanAmount, 2)} (${d.loan.bankName || (isHindi ? 'बैंक' : 'Bank')})` : (isHindi ? 'कोई ऋण नहीं' : 'No Loan'),
                  },
                  {
                    label: isHindi ? 'डीलर सत्यापन' : 'Dealer Verification',
                    value: d.dealerVerification?.chassisNo
                      ? `${d.dealerVerification.status} · Chassis ${d.dealerVerification.chassisNo}`
                      : d.dealerVerification?.status || 'PENDING',
                  },
                  { label: isHindi ? 'डिलीवरी एवं पंजीकरण पता' : 'Delivery & Registration Address', value: deliveryText, wide: true },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? 'भुगतान एवं ट्रेजरी सत्यापन' : 'Payment & Treasury Verification'} icon={CreditCard}>
              <DetailFields
                items={[
                  { label: isHindi ? 'भुगतान माध्यम' : 'Payment Mode', value: paymentMethodLabel(d.paymentMethod) },
                  { label: isHindi ? 'भुगतान स्थिति' : 'Payment Status', value: <Badge variant={payTone(d.paymentStatus)}>{d.paymentStatus || 'UNPAID'}</Badge> },
                  ...(pd
                    ? [
                        { label: isHindi ? 'OR संख्या एवं दिनांक' : 'OR Number & Date', value: [pd.orNumber, pd.orDate].filter(Boolean).join(' · '), mono: true },
                        { label: isHindi ? 'बैंक संदर्भ / UTR' : 'Bank Ref / UTR', value: pd.bankRefNumber, mono: true },
                        { label: isHindi ? 'PO संख्या एवं दिनांक' : 'PO Number & Date', value: [pd.poNumber, pd.poDate].filter(Boolean).join(' · '), mono: true },
                        { label: isHindi ? 'सीएसडी द्वारा कुल प्राप्त' : 'Total Received by CSD', value: formatCurrency(pd.totalAmountReceived, 2), strong: true },
                        { label: isHindi ? 'अतिरिक्त / TCS' : 'Excess / TCS', value: `${isHindi ? 'अतिरिक्त' : 'Excess'} ${formatCurrency(pd.excessPayment, 2)} · TCS ${formatCurrency(pd.tcsCollected, 2)}` },
                        { label: isHindi ? 'दर्ज दिनांक' : 'Recorded On', value: formatDate(pd.recordedAt, true) },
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
                          <strong>{p.paymentNo || (isHindi ? 'भुगतान' : 'Payment')}</strong> · {p.method || p.provider} · {formatCurrency(p.amount, 2)}
                          {p.gatewayTxnId ? ` · UTR/Txn: ${p.gatewayTxnId}` : ''}
                          {bankInfo?.bankName ? ` · ${bankInfo.bankName}${bankInfo.ifsc ? ` (${bankInfo.ifsc})` : ''}` : ''}
                          {p.paidAt ? ` · ${isHindi ? 'भुगतान' : 'Paid'} ${formatDate(p.paidAt, true)}` : ''}
                        </div>
                        {receiptUrl && (
                          <a href={receiptUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {isHindi ? 'रसीद' : 'Receipt'} <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </DetailSection>

            {(d.rejectionReason || (d.rejectionHistory || []).length > 0) && (
              <DetailSection title={isHindi ? 'अस्वीकृति विवरण' : 'Rejection Details'} icon={FileText}>
                <DetailNote tone="bad">
                  {d.rejectionReason || (d.rejectionHistory || []).map((r) => r.reason).filter(Boolean).join(' | ')}
                </DetailNote>
              </DetailSection>
            )}

            {supplyDocLinks.length > 0 && (
              <DetailSection
                title={isHindi ? 'स्थानीय आपूर्ति आदेश दस्तावेज़' : 'Local Supply Order Documents'}
                icon={FileText}
                subtitle={soDocs?.uploadedAt ? `${isHindi ? 'अपलोड दिनांक' : 'Uploaded on'} ${formatDate(soDocs.uploadedAt, true)}` : undefined}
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
              <DetailSection title={isHindi ? 'अपलोड किए गए सत्यापन दस्तावेज़' : 'Uploaded Verification Documents'} icon={FileText}>
                <div className="dp-doc-list">
                  {docs.map((doc, i) => (
                    <a key={doc._id || i} className="dp-doc" href={doc.url || doc.fileUrl || '#'} target="_blank" rel="noopener noreferrer">
                      <span>{doc.name || doc.type || (isHindi ? `दस्तावेज़ ${i + 1}` : `Document ${i + 1}`)}{doc.type && doc.name ? ` (${doc.type})` : ''}</span>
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
            <DetailSection title={isHindi ? 'प्रगति' : 'Progress'} icon={Clock} subtitle={isHindi ? 'यह इंडेंट किस चरण में है' : 'Where this indent stands'}>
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
              <DetailSection title={isHindi ? 'स्थिति इतिहास' : 'Status History'} icon={Clock}>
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
  const { isHindi } = useTranslation();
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
      eyebrow={isHindi ? 'लाभार्थी डोज़ियर' : 'Beneficiary Dossier'}
      title={b?.name || b?.fullName || (isHindi ? 'लाभार्थी' : 'Beneficiary')}
      subtitle={`${isHindi ? 'सेवा सं.' : 'Service No'}: ${b?.serviceNumber || 'N/A'} · ${isHindi ? 'रैंक' : 'Rank'}: ${b?.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces')}`}
      backTo="/csd/beneficiaries"
      backLabel={isHindi ? 'लाभार्थी रजिस्ट्री पर वापस जाएं' : 'Back to Beneficiary Registry'}
      status={<Badge variant={verified ? 'success' : status === 'REJECTED' ? 'danger' : 'warning'}>{verified ? 'VERIFIED' : status === 'REJECTED' ? 'REJECTED' : 'PENDING'}</Badge>}
      loading={isLoading && !b}
      error={!isLoading && !b}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'सेवा संख्या' : 'Service Number', value: b?.serviceNumber || 'N/A' },
        { label: isHindi ? 'वेतन स्तर' : 'Pay Level', value: `${isHindi ? 'स्तर' : 'Level'} ${b?.payLevel || '1'}` },
        { label: isHindi ? 'श्रेणी' : 'Category', value: b?.category || 'DEFENCE' },
        { label: isHindi ? 'पंजीकरण दिनांक' : 'Registered On', value: formatDate(b?.createdAt) },
      ]}
    >
      {b && (
        <DetailColumns
          main={
            <>
              <DetailSection title={isHindi ? 'सेवा विवरण' : 'Service Details'} icon={ShieldCheck}>
                <DetailFields
                  items={[
                    { label: isHindi ? 'पूरा नाम' : 'Full Name', value: b.name || b.fullName, strong: true },
                    { label: isHindi ? 'सेवा संख्या' : 'Service Number', value: b.serviceNumber, mono: true },
                    { label: isHindi ? 'रैंक / कैडर' : 'Rank / Cadre', value: b.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces') },
                    { label: isHindi ? 'वेतन स्तर' : 'Pay Level', value: `${isHindi ? 'स्तर' : 'Level'} ${b.payLevel || '1'}` },
                    { label: isHindi ? 'पात्रता श्रेणी' : 'Entitlement Category', value: b.category || 'DEFENCE' },
                    { label: isHindi ? 'सत्यापन स्थिति' : 'Verification Status', value: verified ? 'VERIFIED' : status || 'PENDING' },
                  ]}
                />
              </DetailSection>
              <DetailSection title={isHindi ? 'पहचान एवं कार्ड' : 'Identity & Card'} icon={CreditCard}>
                <DetailFields
                  items={[
                    { label: isHindi ? 'पैन (PAN)' : 'PAN', value: b.pan, mono: true },
                    { label: isHindi ? 'कैंटीन किराना कार्ड' : 'Canteen Grocery Card', value: b.cardId || 'CSD-CARD', mono: true },
                    { label: isHindi ? 'मोबाइल' : 'Mobile', value: b.mobile || b.phone },
                    { label: isHindi ? 'ईमेल' : 'Email', value: b.email },
                    { label: isHindi ? 'पंजीकरण दिनांक' : 'Registration Date', value: formatDate(b.createdAt, true) },
                  ]}
                />
              </DetailSection>
            </>
          }
          side={
            !isDirector && (
              <DetailSection title={isHindi ? 'शासन नियम' : 'Governance Rule'} icon={ShieldCheck}>
                <DetailNote tone="info">
                  {isHindi ? (
                    <>
                      एडमिन और सीएसडी-मुख्यालय के पास लाभार्थी रजिस्ट्री की केवल <b>पठनीय (view-only)</b> पहुंच है। पंजीकरण अनुमोदन और प्रोफ़ाइल संशोधन का अधिकार केवल <b>सीएस निदेशक (CS Director)</b> के पास है।
                    </>
                  ) : (
                    <>
                      Admin &amp; CSD-HO have strictly <b>view-only</b> access to the Beneficiary Registry. Registration approvals and
                      profile modifications are exclusively exercised by the <b>CS Director</b>.
                    </>
                  )}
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
  const { isHindi } = useTranslation();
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
        setNotice({
          tone: 'bad',
          text: isHindi
            ? 'गेटवे स्थिति जांच अभी अनुपलब्ध है। भुगतान को निपटाया गया चिह्नित नहीं किया गया।'
            : 'Gateway status query is unavailable right now. Payment was not marked settled.',
        });
      } else {
        setNotice({
          tone: 'ok',
          text: isHindi
            ? `गेटवे सत्यापन पूर्ण (${out?.status || 'UPDATED'})।`
            : `Gateway verification completed (${out?.status || 'UPDATED'}).`,
        });
      }
      refetch();
    } catch (err) {
      setNotice({ tone: 'bad', text: getErrorMessage(err, isHindi ? 'गेटवे लेनदेन सत्यापित करने में विफल।' : 'Failed to verify gateway transaction.') });
    }
  };

  const handleCompleteRefund = async (refundId, status) => {
    const ref = (refundRefs[refundId] || '').trim();
    if (status === 'SUCCESS' && ref.length < 3) {
      setNotice({
        tone: 'bad',
        text: isHindi
          ? 'रिफंड पूर्ण चिह्नित करने से पहले बाहरी गेटवे/बैंक रिफंड संदर्भ दर्ज करें।'
          : 'Enter the external gateway/bank refund reference before marking refund complete.',
      });
      return;
    }
    try {
      await completeRefund({ refundId, status, ...(ref ? { gatewayRefundId: ref } : {}) }).unwrap();
      setNotice({
        tone: 'ok',
        text: status === 'SUCCESS'
          ? (isHindi ? 'रिफंड पूर्ण के रूप में चिह्नित।' : 'Refund marked as completed.')
          : (isHindi ? 'रिफंड विफल के रूप में चिह्नित।' : 'Refund marked as failed.'),
      });
      refetch();
    } catch (err) {
      setNotice({ tone: 'bad', text: getErrorMessage(err, isHindi ? 'रिफंड स्थिति अपडेट नहीं हो सकी।' : 'Could not update refund status.') });
    }
  };

  return (
    <DetailPage
      eyebrow={isHindi ? 'भुगतान डोज़ियर' : 'Payment Dossier'}
      title={p.paymentNo || (p._id ? `${isHindi ? 'भुगतान' : 'Payment'} ${String(p._id).slice(-8)}` : (isHindi ? 'भुगतान' : 'Payment'))}
      subtitle={`${channelLabel}${utrRef ? ` · Ref: ${utrRef}` : ''}`}
      backTo="/csd/payments"
      backLabel={isHindi ? 'भुगतानों पर वापस जाएं' : 'Back to Payments'}
      status={<Badge variant={done ? 'success' : p.status === 'FAILED' ? 'danger' : 'warning'}>{p.status || '—'}</Badge>}
      actions={
        !done && isRedirectGateway && (
          <Button variant="primary" icon={RotateCcw} loading={isVerifying} onClick={handleVerify}>
            {isHindi ? 'अभी मिलान करें' : 'Reconcile Now'}
          </Button>
        )
      }
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'प्राप्त राशि' : 'Amount Realized', value: formatCurrency(p.amount, 2), tone: done ? 'ok' : 'warn' },
        { label: isHindi ? 'माध्यम' : 'Channel', value: channelLabel, hint: p.provider || undefined },
        { label: isHindi ? 'लेनदेन दिनांक' : 'Transaction Date', value: formatDate(p.paidAt || p.createdAt) },
        { label: isHindi ? 'मिलान (Reconciliation)' : 'Reconciliation', value: done ? (isHindi ? 'पूर्ण मिलान' : 'Fully Reconciled') : (isHindi ? 'निकासी लंबित' : 'Pending Clearance'), tone: done ? 'ok' : 'warn' },
      ]}
    >
      {notice.text && <DetailNote tone={notice.tone}>{notice.text}</DetailNote>}
      <DetailColumns
        main={
          <>
            <DetailSection title={isHindi ? 'लेनदेन एवं गेटवे' : 'Transaction & Gateway'} icon={CreditCard}>
              <DetailFields
                items={[
                  { label: isHindi ? 'भुगतान सं.' : 'Payment No', value: p.paymentNo || p._id, mono: true, strong: true },
                  { label: isHindi ? 'मांग संदर्भ' : 'Demand Ref', value: demandObj?.demandNo || p.demandNo || rawDemandId, mono: true },
                  { label: isHindi ? 'संबंधित आदेश' : 'Linked Order', value: orderObj?.orderNo || rawOrderId || '—', mono: true },
                  { label: isHindi ? 'भुगतान माध्यम' : 'Payment Channel', value: channelLabel },
                  { label: isHindi ? 'प्रदाता' : 'Provider', value: p.provider, mono: true },
                  { label: isHindi ? 'गेटवे आदेश आईडी' : 'Gateway Order ID', value: p.gatewayOrderId, mono: true },
                  { label: isHindi ? 'UTR / गेटवे लेनदेन आईडी' : 'UTR / Gateway Txn ID', value: utrRef || (isHindi ? 'प्रत्यक्ष ट्रेजरी' : 'Direct Treasury'), mono: true },
                  { label: isHindi ? 'राशि' : 'Amount', value: formatCurrency(p.amount, 2), strong: true },
                  { label: isHindi ? 'वापस की गई राशि' : 'Refunded Amount', value: formatCurrency(p.refundedAmount || 0, 2) },
                  { label: isHindi ? 'प्रारंभ दिनांक' : 'Initiated On', value: formatDate(p.initiatedAt || p.createdAt, true) },
                  { label: isHindi ? 'भुगतान / निपटान दिनांक' : 'Paid / Settled On', value: p.paidAt ? formatDate(p.paidAt, true) : (isHindi ? 'लंबित' : 'Pending') },
                  { label: isHindi ? 'सत्यापन प्रयास' : 'Verify Attempts', value: String(p.verifyAttempts ?? 0), mono: true },
                ]}
              />
            </DetailSection>

            {(selfTx || loanTx || receiptUrl) && (
              <DetailSection
                title={isHindi ? 'प्रत्यक्ष बैंक अंतरण विवरण' : 'Direct Bank Transfer Details'}
                icon={FileText}
                subtitle={p.transferDetails?.submittedAt ? `${isHindi ? 'प्रस्तुत दिनांक' : 'Submitted on'} ${formatDate(p.transferDetails.submittedAt, true)}` : undefined}
              >
                {selfTx && (
                  <DetailFields
                    items={[
                      { label: isHindi ? 'बैंक का नाम' : 'Bank Name', value: selfTx.bankName, strong: true },
                      { label: isHindi ? 'खाताधारक' : 'Account Holder', value: selfTx.accountHolder },
                      { label: isHindi ? 'खाता संख्या' : 'Account Number', value: selfTx.accountNumber, mono: true },
                      { label: isHindi ? 'IFSC कोड' : 'IFSC Code', value: selfTx.ifsc, mono: true },
                      { label: isHindi ? 'UTR संख्या' : 'UTR Number', value: selfTx.utrNumber, mono: true },
                      { label: isHindi ? 'भुगतान की गई राशि' : 'Amount Paid', value: formatCurrency(selfTx.amountPaid, 2), strong: true },
                      { label: isHindi ? 'भुगतान दिनांक' : 'Payment Date', value: formatDate(selfTx.paymentDate) },
                    ]}
                  />
                )}
                {loanTx && (
                  <div style={{ marginTop: 12 }}>
                    <DetailFields
                      items={[
                        { label: isHindi ? 'ऋण बैंक' : 'Loan Bank', value: loanTx.bankName, strong: true },
                        { label: isHindi ? 'ऋण खाताधारक' : 'Loan Account Holder', value: loanTx.accountHolder },
                        { label: isHindi ? 'ऋण खाता सं.' : 'Loan Account No', value: loanTx.accountNumber, mono: true },
                        { label: isHindi ? 'ऋण IFSC' : 'Loan IFSC', value: loanTx.ifsc, mono: true },
                        { label: isHindi ? 'ऋण UTR' : 'Loan UTR', value: loanTx.utrNumber, mono: true },
                        { label: isHindi ? 'भुगतान की गई ऋण राशि' : 'Loan Amount Paid', value: formatCurrency(loanTx.amountPaid, 2) },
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
                      <span>{isHindi ? 'अपलोड की गई बैंक अंतरण रसीद' : 'Uploaded Bank Transfer Receipt'}</span>
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}
              </DetailSection>
            )}

            <DetailSection title={isHindi ? 'लाभार्थी' : 'Beneficiary'} icon={User}>
              <DetailFields
                items={[
                  { label: isHindi ? 'नाम' : 'Name', value: beneficiary.name || beneficiary.fullName || p.userId?.name, strong: true },
                  { label: isHindi ? 'कैंटीन कार्ड आईडी' : 'Canteen Card ID', value: beneficiary.cardId || beneficiary.serviceNumber, mono: true },
                  { label: isHindi ? 'चिप संख्या' : 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: isHindi ? 'सेवा / संगठन' : 'Service / Organization', value: [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ') },
                  { label: isHindi ? 'पात्रता' : 'Entitlement', value: beneficiary.entitlement || beneficiary.rank },
                  { label: isHindi ? 'वेतन स्तर' : 'Pay Level', value: beneficiary.payLevel || demandObj?.payLevel },
                ]}
              />
            </DetailSection>

            {refunds.length > 0 && (
              <DetailSection title={`${isHindi ? 'रिफंड' : 'Refunds'} (${refunds.length})`} icon={RotateCcw}>
                <div className="dp-doc-list">
                  {refunds.map((r, idx) => (
                    <div key={r._id || idx} className="dp-doc" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span>
                        <strong>{r.refundNo || (isHindi ? 'रिफंड' : 'Refund')}</strong> · {formatCurrency(r.amount, 2)} · {r.reason || ''}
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
                              placeholder={isHindi ? 'गेटवे रिफंड संदर्भ' : 'Gateway Refund Ref'}
                              value={refundRefs[r._id] || ''}
                              onChange={(e) => setRefundRefs((prev) => ({ ...prev, [r._id]: e.target.value }))}
                            />
                            <Button
                              size="sm"
                              variant="primary"
                              loading={isCompletingRefund}
                              onClick={() => handleCompleteRefund(r._id, 'SUCCESS')}
                            >
                              {isHindi ? 'रिफंड की पुष्टि करें' : 'Confirm Refund'}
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
  const { isHindi } = useTranslation();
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
      eyebrow={isHindi ? 'आपूर्ति आदेश डोज़ियर' : 'Supply Order Dossier'}
      title={o.orderNo || (o._id ? `${isHindi ? 'आदेश' : 'Order'} ${String(o._id).slice(-8)}` : (isHindi ? 'आपूर्ति आदेश' : 'Supply Order'))}
      subtitle={`${item.name || o.productName || (isHindi ? 'एएफडी वस्तु' : 'AFD Item')}${applicantName ? ` · ${applicantName}` : ''}`}
      backTo="/csd/orders"
      backLabel={isHindi ? 'आपूर्ति आदेशों पर वापस जाएं' : 'Back to Supply Orders'}
      status={<Badge variant={tone}>{String(o.status || '—').replace(/_/g, ' ')}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'कुल स्वीकृत मूल्य' : 'Total Sanction Value', value: formatCurrency(o.amount || o.totalAmount || o.csdPrice, 2), tone: 'ok' },
        {
          label: isHindi ? 'मांग' : 'Demand',
          value: demandObj?.demandNo || o.demandNo || rawDemandId || 'N/A',
          hint: demandObj?.supplyOrderNo ? `SO: ${demandObj.supplyOrderNo}` : undefined,
        },
        { label: isHindi ? 'जारी दिनांक' : 'Date Issued', value: formatDate(o.createdAt) },
        { label: 'SKU', value: item.sku || o.sku || 'N/A', hint: `${isHindi ? 'मात्रा' : 'Qty'}: ${item.quantity || 1}` },
      ]}
    >
      <DetailColumns
        main={
          <>
            <DetailSection title={isHindi ? 'आदेश वस्तुएं' : 'Order Items'} icon={Truck}>
              <DetailFields
                items={[
                  { label: isHindi ? 'वस्तु' : 'Item', value: item.name || o.productName || (isHindi ? 'एएफडी वस्तु' : 'AFD Item'), strong: true },
                  { label: 'SKU', value: item.sku || o.sku, mono: true },
                  { label: isHindi ? 'मात्रा' : 'Quantity', value: isHindi ? `${item.quantity || 1} इकाई` : `${item.quantity || 1} Unit(s)` },
                  { label: isHindi ? 'इकाई मूल्य' : 'Unit Price', value: formatCurrency(item.unitPrice ?? o.amount, 2) },
                  { label: isHindi ? 'कर राशि' : 'Tax Amount', value: formatCurrency(item.taxAmount ?? 0, 2) },
                  { label: isHindi ? 'आदेश राशि' : 'Order Amount', value: formatCurrency(o.amount || o.totalAmount || o.csdPrice, 2), strong: true },
                  { label: isHindi ? 'आदेश सं.' : 'Order No', value: o.orderNo || o.id, mono: true },
                  { label: isHindi ? 'संबंधित मांग' : 'Linked Demand', value: demandObj?.demandNo || o.demandNo || rawDemandId, mono: true },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? 'लाभार्थी' : 'Beneficiary'} icon={User}>
              <DetailFields
                items={[
                  { label: isHindi ? 'नाम' : 'Name', value: applicantName, strong: true },
                  { label: isHindi ? 'कैंटीन कार्ड आईडी' : 'Canteen Card ID', value: cardOrService, mono: true },
                  { label: isHindi ? 'चिप संख्या' : 'Chip Number', value: beneficiary.chipNumber, mono: true },
                  { label: isHindi ? 'सेवा / संगठन' : 'Service / Organization', value: [beneficiary.organization, beneficiary.employmentStatus].filter(Boolean).join(' · ') },
                  { label: isHindi ? 'पात्रता' : 'Entitlement', value: beneficiary.entitlement || beneficiary.rank },
                  { label: isHindi ? 'वेतन स्तर' : 'Pay Level', value: beneficiary.payLevel || demandObj?.payLevel },
                ]}
              />
            </DetailSection>

            <DetailSection title={isHindi ? 'आवंटन एवं डिलीवरी' : 'Allocation & Delivery'} icon={Warehouse}>
              <DetailFields
                items={[
                  { label: isHindi ? 'आपूर्ति आदेश सं.' : 'Supply Order No', value: demandObj?.supplyOrderNo, mono: true },
                  {
                    label: isHindi ? 'OEM / निर्माता' : 'OEM / Manufacturer',
                    value: resolvedOem
                      ? `${resolvedOem.name}${resolvedOem.code ? ` (${resolvedOem.code})` : ''}`
                      : typeof o.oemId === 'string'
                        ? o.oemId
                        : '—',
                  },
                  {
                    label: isHindi ? 'वाणिज्यिक डीलर' : 'Commercial Dealer',
                    value: dealer?.name ? `${dealer.name}${dealer.code ? ` (${dealer.code})` : ''}` : o.dealer,
                    strong: true,
                  },
                  {
                    label: isHindi ? 'आवंटित डिपो' : 'Allocated Depot',
                    value: depot?.name ? `${depot.name}${depot.code ? ` (${depot.code})` : ''}` : o.depot,
                  },
                  {
                    label: isHindi ? 'स्टेशन यूआरसी' : 'Station URC',
                    value: urc?.name ? `${urc.name}${urc.code ? ` (${urc.code})` : ''}` : '—',
                  },
                  {
                    label: isHindi ? 'मूल्य क्षेत्र' : 'Price Zone',
                    value: resolvedZone
                      ? `${resolvedZone.name || resolvedZone.code}${resolvedZone.code && resolvedZone.name !== resolvedZone.code ? ` (${resolvedZone.code})` : ''}`
                      : fallbackDemand?.priceZone || '—',
                  },
                  { label: isHindi ? 'डिलीवरी मोबाइल' : 'Delivery Mobile', value: deliveryAddr.mobile, mono: true },
                  { label: isHindi ? 'ट्रैकिंग / चेसिस सं.' : 'Tracking / Chassis No', value: o.delivery?.chassisNo || o.delivery?.trackingNo, mono: true },
                  { label: isHindi ? 'इंजन / चालान सं.' : 'Engine / Invoice No', value: [o.delivery?.engineNo, o.delivery?.invoiceNo].filter(Boolean).join(' · '), mono: true },
                  { label: isHindi ? 'डिलीवरी पता' : 'Delivery Address', value: deliveryText, wide: true },
                ]}
              />
            </DetailSection>

            {(paymentObj || o.paymentId) && (
              <DetailSection title={isHindi ? 'भुगतान संदर्भ' : 'Payment Reference'} icon={CreditCard}>
                <DetailFields
                  items={[
                    { label: isHindi ? 'भुगतान सं.' : 'Payment No', value: paymentObj?.paymentNo || (typeof o.paymentId === 'string' ? o.paymentId : ''), mono: true },
                    { label: isHindi ? 'UTR / गेटवे लेनदेन आईडी' : 'UTR / Gateway Txn ID', value: paymentObj?.gatewayTxnId, mono: true },
                    { label: isHindi ? 'माध्यम' : 'Method', value: paymentObj?.method || paymentObj?.provider },
                    { label: isHindi ? 'स्थिति' : 'Status', value: paymentObj?.status ? <Badge variant={paymentObj.status === 'SUCCESS' ? 'success' : 'warning'}>{paymentObj.status}</Badge> : '—' },
                    { label: isHindi ? 'भुगतान राशि' : 'Paid Amount', value: paymentObj?.amount != null ? formatCurrency(paymentObj.amount, 2) : '—', strong: true },
                    { label: isHindi ? 'भुगतान दिनांक' : 'Paid On', value: paymentObj?.paidAt ? formatDate(paymentObj.paidAt, true) : '—' },
                  ]}
                />
              </DetailSection>
            )}
          </>
        }
        side={
          history.length > 0 && (
            <DetailSection title={isHindi ? 'आदेश स्थिति इतिहास' : 'Order Status History'} icon={Clock}>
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
  const { isHindi } = useTranslation();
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
      setToast(isHindi ? `टिकट स्थिति ${currentStatus} पर अपडेट की गई।` : `Ticket status updated to ${currentStatus}.`);
      setResolutionSummary('');
      refetch();
    } catch (err) {
      alert(err?.data?.message || (isHindi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status'));
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    try {
      await addMessage({ id: t._id || id, text: replyText.trim(), internal: false }).unwrap();
      setReplyText('');
      setToast(isHindi ? 'आधिकारिक उत्तर सफलतापूर्वक पोस्ट किया गया।' : 'Official reply posted successfully.');
      refetch();
    } catch (err) {
      alert(err?.data?.message || (isHindi ? 'उत्तर पोस्ट करने में विफल' : 'Failed to post reply'));
    }
  };

  return (
    <DetailPage
      eyebrow={isHindi ? 'सहायता टिकट' : 'Support Ticket'}
      title={t.ticketNo || (isHindi ? 'टिकट' : 'Ticket')}
      subtitle={t.subject}
      backTo="/csd/support"
      backLabel={isHindi ? 'सहायता टिकटों पर वापस जाएं' : 'Back to Support Tickets'}
      status={<Badge variant={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'success' : 'warning'}>{t.status || '—'}</Badge>}
      loading={isLoading}
      error={isError || (!isLoading && !raw)}
      onRetry={refetch}
      summary={[
        { label: isHindi ? 'शिकायतकर्ता' : 'Complainant', value: t.requester?.name || 'N/A' },
        { label: isHindi ? 'संपर्क' : 'Contact', value: t.requester?.mobile || t.requester?.email || 'N/A' },
        { label: isHindi ? 'श्रेणी' : 'Category', value: t.category || '—' },
        { label: isHindi ? 'दर्ज दिनांक' : 'Logged On', value: formatDate(t.createdAt) },
      ]}
    >
      {toast && <DetailNote tone="ok">{toast}</DetailNote>}
      <DetailColumns
        main={
          <>
            <DetailSection title={t.subject || (isHindi ? 'शिकायत' : 'Complaint')} icon={FileText}>
              <p className="pre-wrap" style={{ margin: 0, lineHeight: 1.6 }}>{t.description || (isHindi ? 'कोई विवरण नहीं दिया गया।' : 'No description provided.')}</p>
            </DetailSection>

            <DetailSection title={isHindi ? 'संवाद' : 'Conversation'} icon={MessageSquare} subtitle={isHindi ? 'शिकायतकर्ता के साथ आधिकारिक संवाद' : 'Official communications with the complainant'}>
              {messages.length > 0 && (
                <div className="dp-thread">
                  {messages.map((m, i) => (
                    <div key={m._id || i} className="dp-msg">
                      <b>
                        {m.senderName || m.by || m.sender?.name || (isHindi ? 'अधिकारी' : 'Officer')} · {formatDate(m.createdAt, true)}
                        {m.internal ? (isHindi ? ' · आंतरिक नोट' : ' · Internal note') : ''}
                      </b>
                      {m.text || m.message}
                    </div>
                  ))}
                </div>
              )}
              <div className="dp-form-row">
                <label htmlFor="tk-reply">{isHindi ? 'आधिकारिक संदेश पोस्ट करें' : 'Post Official Communication'}</label>
                <textarea
                  id="tk-reply"
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={isHindi ? 'शिकायतकर्ता को उत्तर टाइप करें...' : 'Type reply to complainant...'}
                  className="form-control"
                />
              </div>
              <Button size="sm" variant="outline" icon={MessageSquare} loading={isMessaging} disabled={!replyText.trim()} onClick={handleSendReply}>
                {isHindi ? 'आधिकारिक उत्तर पोस्ट करें' : 'Post Official Reply'}
              </Button>
            </DetailSection>
          </>
        }
        side={
          <DetailSection title={isHindi ? 'समाधान एवं चरण अपडेट' : 'Resolution & Stage Update'} icon={CheckCircle2}>
            <div className="dp-form-row">
              <label htmlFor="tk-status">{isHindi ? 'लक्षित स्थिति' : 'Target Status'}</label>
              <select id="tk-status" value={currentStatus} onChange={(e) => setActionStatus(e.target.value)} className="form-control">
                {['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {currentStatus === 'RESOLVED' && (
              <div className="dp-form-row">
                <label htmlFor="tk-res">{isHindi ? 'समाधान सारांश (अनिवार्य)' : 'Resolution Summary (mandatory)'}</label>
                <textarea
                  id="tk-res"
                  rows={3}
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                  placeholder={isHindi ? 'सटीक समाधान नोट और की गई कार्रवाई दर्ज करें...' : 'Enter precise resolution notes and action taken...'}
                  className="form-control"
                />
              </div>
            )}
            <Button size="sm" variant="primary" loading={isUpdating} onClick={handleUpdateStatus}>
              {isHindi ? 'स्थिति अपडेट लागू करें' : 'Apply Status Update'}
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
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const { state } = useLocation();
  const { data, isLoading, refetch } = useGetUsersQuery({});
  const [updateUserStatus, { isLoading: isToggling }] = useUpdateUserStatusMutation();
  const [toast, setToast] = useState('');

  const raw = asList(data).find((x) => idOf(x) === String(id));
  const u = raw
    ? {
        id: idOf(raw),
        name: raw.name || (isHindi ? 'आधिकारिक उपयोगकर्ता' : 'Official User'),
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
      setToast(isHindi ? `उपयोगकर्ता ${u.name} की स्थिति अपडेट की गई।` : `User ${u.name} status updated.`);
      refetch();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता स्थिति अपडेट करने में विफल' : 'Failed to update user status'));
    }
  };

  return (
    <DetailPage
      eyebrow={isHindi ? 'उपयोगकर्ता डोज़ियर' : 'User Dossier'}
      title={u?.name || (isHindi ? 'उपयोगकर्ता' : 'User')}
      subtitle={`ID: ${u?.id || '—'} · ${isHindi ? 'भूमिका' : 'Role'}: ${ROLE_LABELS[u?.role] || u?.role || '—'}`}
      backTo="/csd/users"
      backLabel={isHindi ? 'उपयोगकर्ताओं पर वापस जाएं' : 'Back to Users'}
      status={u && <StatusBadge status={u.status} />}
      actions={
        u && (
          <Button variant="outline" loading={isToggling} onClick={toggle}>
            {u.status === 'Active' ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
          </Button>
        )
      }
      loading={isLoading && !u}
      error={!isLoading && !u}
      onRetry={refetch}
    >
      {toast && <DetailNote tone="ok">{toast}</DetailNote>}
      {u && (
        <DetailColumns
          main={
            <DetailSection title={isHindi ? 'खाता विवरण' : 'Account Details'} icon={User}>
              <DetailFields
                items={[
                  { label: isHindi ? 'उपयोगकर्ता आईडी' : 'User ID', value: u.id, mono: true },
                  { label: isHindi ? 'उपयोगकर्ता नाम' : 'Username', value: u.username, mono: true },
                  { label: isHindi ? 'भूमिका प्राधिकार' : 'Role Authority', value: ROLE_LABELS[u.role] || u.role, strong: true },
                  { label: isHindi ? 'खाता स्थिति' : 'Account Status', value: <StatusBadge status={u.status} /> },
                  { label: isHindi ? 'ईमेल' : 'Email', value: u.email },
                  { label: isHindi ? 'फ़ोन' : 'Phone', value: u.phone },
                  { label: isHindi ? 'आवंटित डिपो / इकाई' : 'Assigned Depot / Unit', value: u.depot || u.department || (isHindi ? 'राष्ट्रीय मुख्यालय' : 'National HQ') },
                  { label: isHindi ? 'निर्मित दिनांक' : 'Created On', value: formatDate(u.createdAt) },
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
function OrgDetail({ kind, kindPlural, useQuery, listPath, editBase, eyebrow, buildFields, parentLabel, parentValue, buildSummary }) {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: raw, isLoading, isError, refetch } = useQuery(id);
  const o = unwrap(raw) || {};
  const location = [o.city, o.state].filter(Boolean).join(', ');
  const isActive = o.active ?? o.status === 'ACTIVE';
  const built = buildFields(o);
  const subtitleParts = [
    `${isHindi ? 'कोड' : 'Code'}: ${o.code || '—'}`,
    o.legalName && o.legalName !== o.name ? o.legalName : '',
    parentValue(o) ? `${parentLabel}: ${parentValue(o)}` : '',
  ].filter(Boolean);
  const summaryItems = buildSummary
    ? buildSummary(o, { location, isActive })
    : [
        { label: isHindi ? 'कोड' : 'Code', value: o.code || '—' },
        { label: isHindi ? 'स्थान' : 'Location', value: location || '—' },
        { label: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person', value: o.person || o.contactPerson?.name || (typeof o.contactPerson === 'string' ? o.contactPerson : '') || '—' },
        { label: isHindi ? 'स्थिति' : 'Status', value: isActive ? (isHindi ? 'सक्रिय' : 'Active') : (isHindi ? 'निष्क्रिय' : 'Inactive'), tone: isActive ? 'ok' : 'bad' },
      ];

  return (
    <DetailPage
      eyebrow={eyebrow}
      title={o.name || kind}
      subtitle={subtitleParts.join(' · ')}
      backTo={listPath}
      backLabel={isHindi ? `${kindPlural || kind} पर वापस जाएं` : `Back to ${kind}s`}
      status={<ActiveBadge active={isActive} />}
      actions={
        <Button variant="outline" icon={Edit2} onClick={() => navigate(`${editBase}/${o._id || o.id || id}/edit`)}>
          {isHindi ? `${kind} संपादित करें` : `Edit ${kind}`}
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
              <DetailSection title={built.corporateTitle || (isHindi ? 'कॉर्पोरेट पहचान' : 'Corporate Identity')} icon={Building2}>
                <DetailFields items={built.corporate} />
              </DetailSection>
            )}
            <DetailSection title={isHindi ? 'संपर्क विवरण' : 'Contact Details'} icon={Phone}>
              <DetailFields items={built.contact} />
            </DetailSection>
            <DetailSection title={isHindi ? 'स्थान' : 'Location'} icon={MapPin}>
              <DetailFields
                items={[
                  { label: isHindi ? 'शहर' : 'City', value: o.city },
                  { label: isHindi ? 'राज्य' : 'State', value: o.state },
                  { label: isHindi ? 'पिनकोड' : 'Pincode', value: o.pincode, mono: true },
                  { label: isHindi ? 'पता' : 'Address', value: o.address, wide: true },
                ]}
              />
            </DetailSection>
          </>
        }
        side={
          built.identity.length > 0 && (
            <DetailSection title={isHindi ? 'पंजीकरण एवं ऑडिट' : 'Registration & Audit'} icon={Building2}>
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
  const { isHindi } = useTranslation();
  const { data: categories = [] } = useGetCategoriesQuery();
  return (
    <OrgDetail
      kind={isHindi ? 'OEM' : 'OEM'}
      kindPlural={isHindi ? 'OEM सूची' : 'OEMs'}
      eyebrow={isHindi ? 'OEM प्रोफ़ाइल' : 'OEM Profile'}
      useQuery={useGetOemByIdQuery}
      listPath="/csd/oems"
      editBase="/csd/oems"
      parentLabel="GSTIN"
      parentValue={(o) => o.gstin || o.gstNumber}
      buildSummary={(o, { location, isActive }) => [
        { label: isHindi ? 'कोड' : 'Code', value: o.code || '—' },
        { label: isHindi ? 'श्रेणी' : 'Category', value: formatOemCategories(o, categories) || '—' },
        { label: isHindi ? 'स्थान' : 'Location', value: location || '—' },
        {
          label: isHindi ? 'स्थिति' : 'Status',
          value: isActive ? (isHindi ? 'सक्रिय' : 'Active') : (isHindi ? 'निष्क्रिय' : 'Inactive'),
          hint: o.approvalStatus ? `${isHindi ? 'पैनलीकरण' : 'Empanelment'}: ${o.approvalStatus}` : undefined,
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
            { label: isHindi ? 'पंजीकृत नाम' : 'Registered Name', value: o.name, strong: true },
            { label: isHindi ? 'विधिक नाम' : 'Legal Name', value: o.legalName || o.name },
            { label: isHindi ? 'संक्षिप्त नाम' : 'Short Name', value: o.shortName || o.code },
            { label: isHindi ? 'श्रेणियां' : 'Categories', value: categoryText },
            { label: isHindi ? 'अनुमोदन स्थिति' : 'Approval Status', value: <Badge variant={approvalTone(approvalStatus)}>{approvalStatus}</Badge> },
            { label: isHindi ? 'पोर्टल स्थिति' : 'Portal Status', value: portalStatus, mono: true },
          ],
          contact: [
            { label: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person', value: contactName },
            { label: isHindi ? 'प्राथमिक फ़ोन' : 'Primary Phone', value: contactPhone, mono: true },
            { label: isHindi ? 'वैकल्पिक फ़ोन' : 'Alternate Phone', value: o.alternatePhone, mono: true },
            { label: isHindi ? 'आधिकारिक ईमेल' : 'Official Email', value: contactEmail },
          ],
          identity: [
            { label: isHindi ? 'सीएसडी कोड' : 'CSD Code', value: o.code, mono: true },
            { label: isHindi ? 'विक्रेता कोड' : 'Vendor Code', value: o.vendorCode, mono: true },
            { label: isHindi ? 'फ़र्म कोड' : 'Firm Code', value: o.firmCode, mono: true },
            { label: 'GSTIN', value: o.gstin || o.gstNumber, mono: true },
            { label: isHindi ? 'पैन संख्या' : 'PAN Number', value: o.panNumber, mono: true },
            { label: isHindi ? 'लॉगिन उपयोगकर्ता नाम' : 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: isHindi ? 'निर्मित दिनांक' : 'Created On', value: formatDate(o.createdAt, true) },
            { label: isHindi ? 'अंतिम अपडेट' : 'Last Updated', value: formatDate(o.updatedAt, true) },
          ],
        };
      }}
    />
  );
}

export function CsdDealerDetail() {
  const { isHindi } = useTranslation();
  return (
    <OrgDetail
      kind={isHindi ? 'डीलर' : 'Dealer'}
      kindPlural={isHindi ? 'डीलर सूची' : 'Dealers'}
      eyebrow={isHindi ? 'डीलरशिप प्रोफ़ाइल' : 'Dealership Profile'}
      useQuery={useGetDealerByIdQuery}
      listPath="/csd/dealers"
      editBase="/csd/dealers"
      parentLabel="OEM"
      parentValue={(o) => o.oemId?.name}
      buildFields={(o) => ({
        contact: [
          { label: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person', value: o.person },
          { label: isHindi ? 'फ़ोन' : 'Phone', value: o.phone },
          { label: isHindi ? 'ईमेल' : 'Email', value: o.email },
        ],
        identity: [
          { label: isHindi ? 'डीलर कोड' : 'Dealer Code', value: o.code, mono: true },
          { label: isHindi ? 'अधिकृत OEM' : 'Authorised OEM', value: o.oemId?.name || (isHindi ? 'अधिकृत OEM' : 'Authorized OEM') },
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
  const { isHindi } = useTranslation();
  const { data: allUrcs = [] } = useGetUrcsQuery();
  return (
    <OrgDetail
      kind={isHindi ? 'डिपो' : 'Depot'}
      kindPlural={isHindi ? 'डिपो सूची' : 'Depots'}
      eyebrow={isHindi ? 'क्षेत्रीय डिपो प्रोफ़ाइल' : 'Regional Depot Profile'}
      useQuery={useGetDepotByIdQuery}
      listPath="/csd/depots"
      editBase="/csd/depots"
      parentLabel={isHindi ? 'मूल्य क्षेत्र' : 'Price Zone'}
      parentValue={(o) => o.priceZoneId?.name || o.priceZoneId?.code}
      buildSummary={(o, { location, isActive }) => {
        const urcCount = Array.isArray(o.urcIds) ? o.urcIds.length : 0;
        const pz = o.priceZoneId && typeof o.priceZoneId === 'object' ? o.priceZoneId : null;
        return [
          { label: isHindi ? 'कोड' : 'Code', value: o.code || '—' },
          { label: isHindi ? 'मूल्य क्षेत्र' : 'Price Zone', value: pz?.name || pz?.code || '—', hint: pz?.code && pz?.name !== pz?.code ? pz.code : undefined },
          { label: isHindi ? 'स्थान' : 'Location', value: location || o.state || '—', hint: isHindi ? `${urcCount} संबद्ध यूआरसी` : `${urcCount} Attached URC${urcCount === 1 ? '' : 's'}` },
          { label: isHindi ? 'स्थिति' : 'Status', value: isActive ? (isHindi ? 'सक्रिय' : 'Active') : (isHindi ? 'निष्क्रिय' : 'Inactive'), tone: isActive ? 'ok' : 'bad' },
        ];
      }}
      buildFields={(o) => {
        const pz = o.priceZoneId && typeof o.priceZoneId === 'object' ? o.priceZoneId : null;
        const statesList = Array.isArray(o.states) && o.states.length ? o.states : (o.state ? [o.state] : []);
        const urcNames = formatDepotUrcs(o, allUrcs);
        const urcCount = Array.isArray(o.urcIds) ? o.urcIds.length : 0;

        return {
          corporateTitle: isHindi ? 'क्षेत्राधिकार एवं यूआरसी मानचित्रण' : 'Jurisdiction & URC Mapping',
          corporate: [
            { label: isHindi ? 'मूल्य क्षेत्र' : 'Price Zone', value: pz?.name || '—', strong: true },
            { label: isHindi ? 'मूल्य क्षेत्र कोड' : 'Price Zone Code', value: pz?.code, mono: true },
            { label: isHindi ? 'आच्छादित राज्य' : 'Covered States', value: statesList.join(', ') || o.state },
            { label: isHindi ? 'क्षेत्र स्थिति' : 'Zone Status', value: pz ? <ActiveBadge active={pz.active} /> : '—' },
            { label: isHindi ? `संबद्ध यूआरसी (${urcCount})` : `Attached URCs (${urcCount})`, value: urcNames.length ? urcNames.join(', ') : (urcCount ? `${urcCount} URC(s)` : ''), wide: true },
          ],
          contact: [
            { label: isHindi ? 'प्रभारी अधिकारी' : 'Officer-in-Charge', value: o.person || o.userId?.name },
            { label: isHindi ? 'फ़ोन' : 'Phone', value: o.phone || o.userId?.mobile, mono: true },
            { label: isHindi ? 'ईमेल' : 'Email', value: o.email || o.userId?.email },
          ],
          identity: [
            { label: isHindi ? 'डिपो कोड' : 'Depot Code', value: o.code, mono: true },
            { label: isHindi ? 'मूल्य क्षेत्र कोड' : 'Price Zone Code', value: pz?.code, mono: true },
            { label: isHindi ? 'संबद्ध यूआरसी' : 'Attached URCs', value: String(urcCount), mono: true },
            { label: isHindi ? 'लॉगिन उपयोगकर्ता नाम' : 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: isHindi ? 'निर्मित दिनांक' : 'Created On', value: formatDate(o.createdAt, true) },
            { label: isHindi ? 'अंतिम अपडेट' : 'Last Updated', value: formatDate(o.updatedAt, true) },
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
  const { isHindi } = useTranslation();
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  return (
    <OrgDetail
      kind={isHindi ? 'यूआरसी' : 'URC'}
      kindPlural={isHindi ? 'यूआरसी सूची' : 'URCs'}
      eyebrow={isHindi ? 'यूआरसी स्टेशन प्रोफ़ाइल' : 'URC Station Profile'}
      useQuery={useGetUrcByIdQuery}
      listPath="/csd/urcs"
      editBase="/csd/urcs"
      parentLabel={isHindi ? 'मूल डिपो' : 'Parent Depot'}
      parentValue={(o) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        if (!depot?.name) return depot?.code || '';
        return depot.code ? `${depot.name} (${depot.code})` : depot.name;
      }}
      buildSummary={(o, { location, isActive }) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        const zone = resolveUrcPriceZone(depot, priceZones);
        return [
          { label: isHindi ? 'कोड' : 'Code', value: o.code || '—' },
          { label: isHindi ? 'मूल डिपो' : 'Parent Depot', value: depot?.name || '—', hint: depot?.code || undefined },
          {
            label: isHindi ? 'स्थान' : 'Location',
            value: location || o.state || '—',
            hint: zone?.name ? `${isHindi ? 'मूल्य क्षेत्र' : 'Price Zone'}: ${zone.name}` : undefined,
          },
          { label: isHindi ? 'स्थिति' : 'Status', value: isActive ? (isHindi ? 'सक्रिय' : 'Active') : (isHindi ? 'निष्क्रिय' : 'Inactive'), tone: isActive ? 'ok' : 'bad' },
        ];
      }}
      buildFields={(o) => {
        const depot = o.depotId && typeof o.depotId === 'object' ? o.depotId : null;
        const zone = resolveUrcPriceZone(depot, priceZones);
        const depotLocation = [depot?.city, depot?.state].filter(Boolean).join(', ');

        return {
          corporateTitle: isHindi ? 'डिपो एवं मूल्य क्षेत्र मानचित्रण' : 'Depot & Price Zone Mapping',
          corporate: [
            { label: isHindi ? 'मूल डिपो' : 'Parent Depot', value: depot?.name || '—', strong: true },
            { label: isHindi ? 'डिपो कोड' : 'Depot Code', value: depot?.code, mono: true },
            { label: isHindi ? 'डिपो स्थान' : 'Depot Location', value: depotLocation },
            { label: isHindi ? 'डिपो स्थिति' : 'Depot Status', value: depot ? <ActiveBadge active={depot.active} /> : '—' },
            {
              label: isHindi ? 'मूल्य क्षेत्र' : 'Price Zone',
              value: zone ? `${zone.name || zone.code}${zone.code && zone.name !== zone.code ? ` (${zone.code})` : ''}` : '—',
              wide: true,
            },
          ],
          contact: [
            { label: isHindi ? 'प्रभारी अधिकारी' : 'Officer-in-Charge', value: o.person || o.userId?.name },
            { label: isHindi ? 'फ़ोन' : 'Phone', value: o.phone || o.userId?.mobile, mono: true },
            { label: isHindi ? 'ईमेल' : 'Email', value: o.email || o.userId?.email },
          ],
          identity: [
            { label: isHindi ? 'यूआरसी कोड' : 'URC Code', value: o.code, mono: true },
            { label: isHindi ? 'मूल डिपो' : 'Parent Depot', value: depot?.name || (isHindi ? 'संबद्ध डिपो' : 'Attached Depot') },
            { label: isHindi ? 'डिपो कोड' : 'Depot Code', value: depot?.code, mono: true },
            { label: isHindi ? 'मूल्य क्षेत्र कोड' : 'Price Zone Code', value: zone?.code, mono: true },
            { label: isHindi ? 'लॉगिन उपयोगकर्ता नाम' : 'Login Username', value: o.userId?.username, mono: true, hidden: !o.userId?.username },
            { label: isHindi ? 'निर्मित दिनांक' : 'Created On', value: formatDate(o.createdAt, true) },
            { label: isHindi ? 'अंतिम अपडेट' : 'Last Updated', value: formatDate(o.updatedAt, true) },
          ],
        };
      }}
    />
  );
}
