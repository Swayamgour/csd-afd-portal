import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { ErrorState } from '../../components/common/States.jsx';
import DepotDemandActions from './DepotDemandActions.jsx';
import { useGetDemandByIdQuery, useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { fmtINR, getStatusLabel, hasPaymentDetails, hasSupplyOrderDocs } from '../../utils/demandStatus.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

const Step = ({ done, label }) => (
  <li style={{ listStyle: 'none', margin: '4px 0' }}>{done ? '✅' : '⬜'} {label}</li>
);

export function DepotDemandDetail() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const { data: raw, isLoading, error, refetch } = useGetDemandByIdQuery(id);
  // list items carry latestPayment (incl. bank-transfer details); the single-demand endpoint may not
  const { data: list } = useGetDemandsQuery();

  if (isLoading) return <Loader label={isHindi ? 'मांग लोड हो रही है...' : 'Loading demand...'} />;
  if (error || !raw) return <ErrorState message={isHindi ? 'मांग लोड नहीं की जा सकी।' : 'Demand could not be loaded.'} />;

  const fromList = (list?.items || []).find((d) => String(d._id || d.id) === String(id));
  const demand = { ...(raw?.data || raw), latestPayment: fromList?.latestPayment || raw?.latestPayment, statusLabel: fromList?.statusLabel || raw?.statusLabel };

  return (
    <div>
      <div className="mb-2">
        <Link to="/depot/demands" className="row align-center gap-1 link small font-semibold"><ArrowLeft size={16} /> {isHindi ? 'मांग सूची पर लौटें' : 'Back to Demands'}</Link>
      </div>
      <PageHeader
        title={`${isHindi ? 'मांग' : 'Demand'} ${demand.demandNo || String(demand._id).slice(-8).toUpperCase()}`}
        subtitle={`${demand.productSnapshot?.name || ''} · ${fmtINR(demand.totalAmount)}`}
        badge={<StatusBadge status={demand.status} />}
      />
      {Number(demand.resubmissionCount) > 0 && (
        <div className="csd-alert-banner info mb-2">
          <div>
            <strong>{isHindi ? `लाभार्थी द्वारा पुनः जमा (${demand.resubmissionCount})` : `Resubmitted by beneficiary (${demand.resubmissionCount})`}</strong>
            <p className="mb-0 text-xs">
              {isHindi ? 'पूर्व में अस्वीकृत:' : 'Previously rejected:'} {(demand.rejectionHistory || []).map((r) => r.reason).filter(Boolean).join(' | ') || demand.rejectionReason || '—'}. {isHindi ? 'कृपया सुधारे गए विवरण और दस्तावेज़ों की पुनः जांच करें।' : 'Please re-verify the corrected details and documents.'}
            </p>
          </div>
        </div>
      )}
      <Card title={isHindi ? 'डिपो कार्यप्रवाह' : 'Depot workflow'} subtitle={getStatusLabel(demand)} className="mb-2">
        <ol style={{ padding: 0 }}>
          <Step done={!['CREATED'].includes(String(demand.status).toUpperCase())} label={isHindi ? 'चरण 1: मांग की जांच और स्वीकृति (भुगतान सक्रिय)' : 'Stage 1: demand scrutinised and approved (payment enabled)'} />
          <Step done={['PAID', 'PENDING_VERIFICATION'].includes(String(demand.paymentStatus).toUpperCase())} label={isHindi ? 'लाभार्थी द्वारा भुगतान किया गया' : 'Payment made by beneficiary'} />
          <Step done={hasPaymentDetails(demand)} label={isHindi ? 'सीएसडी द्वारा प्राप्त भुगतान दर्ज (OR, बैंक संदर्भ, PO)' : 'Payment Received By CSD recorded (OR, bank ref, PO)'} />
          <Step done={hasSupplyOrderDocs(demand)} label={isHindi ? 'लोकल सप्लाई ऑर्डर अपलोड (आधिकारिक रसीद, सप्लाई ऑर्डर, प्राधिकरण पत्र)' : 'Local Supply Order uploaded (Official Receipt, Supply Order, Authority Letter)'} />
          <Step done={['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(String(demand.status).toUpperCase())} label={isHindi ? 'चरण 2: स्वीकृत — यूआरसी को सप्लाई ऑर्डर जारी' : 'Stage 2: approved — Supply Order issued to URC'} />
        </ol>
        <div className="mt-2"><DepotDemandActions demand={demand} onChanged={refetch} /></div>
      </Card>

      <div className="grid-2-col gap-2">
        <Card title={isHindi ? 'लाभार्थी एवं डिलीवरी' : 'Beneficiary & Delivery'}>
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'लाभार्थी का नाम:' : 'Beneficiary Name:'}</span>
              <span className="font-semibold">{demand.beneficiaryId?.name || demand.beneficiaryId?.fullName || demand.userId?.name || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'कार्ड आईडी / चिप संख्या:' : 'Card ID / Chip No:'}</span>
              <span className="font-mono">{[demand.beneficiaryId?.cardId, demand.beneficiaryId?.chipNumber].filter(Boolean).join(' · ') || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'संगठन / पात्रता:' : 'Organization / Entitlement:'}</span>
              <span>{[demand.beneficiaryId?.organization, demand.beneficiaryId?.entitlement].filter(Boolean).join(' · ') || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'वेतन स्तर (मांग / प्रोफ़ाइल):' : 'Pay Level (Demand / Profile):'}</span>
              <span>{[demand.payLevel, demand.beneficiaryId?.payLevel].filter(Boolean).join(' / ') || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'डीलर / यूआरसी:' : 'Dealer / URC:'}</span>
              <span>
                {[demand.dealerId?.name, demand.urcId?.name].filter(Boolean).join(' → ') || '—'}
              </span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'डिलीवरी पता:' : 'Delivery Address:'}</span>
              <span className="text-right">
                {[demand.deliveryAddress?.address, demand.deliveryAddress?.city, demand.deliveryAddress?.state, demand.deliveryAddress?.pinCode].filter(Boolean).join(', ') || '—'}
              </span>
            </div>
          </div>
        </Card>

        <Card title={isHindi ? 'मूल्य एवं भुगतान अभिलेख' : 'Pricing & Payment Record'}>
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'SKU / रंग / मात्रा:' : 'SKU / Colour / Qty:'}</span>
              <span>{[demand.productSnapshot?.sku, demand.selectedColor, `${demand.quantity || 1} ${isHindi ? 'इकाई' : 'Unit'}`].filter(Boolean).join(' · ')}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'स्वीकृत राशि:' : 'Sanction Amount:'}</span>
              <span className="font-semibold">{fmtINR(demand.totalAmount)}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'भुगतान माध्यम / स्थिति:' : 'Payment Mode / Status:'}</span>
              <span>{[demand.paymentMethod, demand.paymentStatus].filter(Boolean).join(' · ') || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'सप्लाई ऑर्डर संख्या:' : 'Supply Order No:'}</span>
              <span className="font-mono font-semibold">{demand.supplyOrderNo || (isHindi ? 'लंबित' : 'Pending')}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'OR संख्या / बैंक संदर्भ:' : 'OR Number / Bank Ref:'}</span>
              <span className="font-mono">
                {[demand.paymentDetails?.orNumber ? `OR ${demand.paymentDetails.orNumber}` : '', demand.paymentDetails?.bankRefNumber ? `UTR ${demand.paymentDetails.bankRefNumber}` : ''].filter(Boolean).join(' · ') || '—'}
              </span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'PO संख्या / तिथि:' : 'PO Number / Date:'}</span>
              <span className="font-mono">{[demand.paymentDetails?.poNumber, demand.paymentDetails?.poDate].filter(Boolean).join(' · ') || '—'}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
export default DepotDemandDetail;
