import React from 'react';
import { X, FileText } from 'lucide-react';
import { useGetDemandSummaryQuery } from '../../../redux/api/demandApi.js';
import { fmtINR } from '../../../utils/demandStatus.js';
import Loader from '../../../components/common/Loader.jsx';
import { useTranslation } from '../../../i18n/index.js';

const Row = ({ k, v }) => (
  <tr>
    <td className="muted" style={{ width: '38%' }}>{k}</td>
    <td><strong>{v ?? '—'}</strong></td>
  </tr>
);
const d8 = (x) => (x ? new Date(x).toLocaleDateString('en-GB') : '—');
const fileLink = (u, label = 'View') => (u ? <a href={u} target="_blank" rel="noreferrer" className="link">{label}</a> : '—');

/** Read-only "Summary" for the depot (Depot Manual): item, SKU-zone, price breakup, parties, documents, payment, supply order. */
export default function DemandSummaryModal({ isOpen, onClose, demand }) {
  const { isHindi } = useTranslation();
  const id = demand?._id || demand?.id;
  const { data: s, isLoading, error } = useGetDemandSummaryQuery(id, { skip: !isOpen || !id });
  if (!isOpen || !demand) return null;

  const viewText = isHindi ? 'देखें' : 'View';

  const pb = s?.priceBreakup;
  const t = demand.latestPayment?.transferDetails;
  const b = s?.beneficiary || {};
  const docs = Array.isArray(s?.documents) ? s.documents : [];
  const pd = s?.paymentDetails;

  return (
    <div className="csd-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="csd-modal-container" style={{ maxWidth: 860, maxHeight: '90vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div className="csd-modal-header between">
          <div className="row align-center gap-1">
            <FileText size={18} className="text-brand" />
            <h3 className="csd-modal-title">{isHindi ? 'सारांश' : 'Summary'} · {demand.demandNo || id}</h3>
          </div>
          <button type="button" className="csd-modal-close-btn" onClick={onClose} aria-label={isHindi ? 'मोडल बंद करें' : 'Close modal'}><X size={18} /></button>
        </div>
        <div className="csd-modal-body">
          {isLoading && <Loader variant="inline" size="sm" label={isHindi ? 'सारांश लोड हो रहा है' : 'Loading summary'} />}
          {error && <div className="alert-banner error">{isHindi ? 'सारांश लोड नहीं हो सका।' : 'Could not load summary.'}</div>}
          {s && (
            <>
              <h4>{isHindi ? 'उत्पाद विवरण' : 'Item'}</h4>
              <table className="table"><tbody>
                <Row k={isHindi ? 'स्थिति' : 'Status'} v={s.statusLabel} />
                <Row k={isHindi ? 'मांग दिनांक' : 'Indent date'} v={d8(s.createdAt)} />
                <Row k={isHindi ? 'उत्पाद' : 'Product'} v={s.product?.name} />
                <Row k="SKU" v={s.product?.sku} />
                <Row k={isHindi ? 'रंग / मात्रा' : 'Colour / Qty'} v={`${s.product?.color || '—'} / ${s.product?.quantity || 1}`} />
                <Row k={isHindi ? 'मूल्य क्षेत्र' : 'Price zone'} v={s.priceZone} />
                <Row k={isHindi ? 'डिपो' : 'Depot'} v={s.depot?.name} />
                <Row k="URC" v={s.urc?.name} />
                <Row k={isHindi ? 'डीलर' : 'Dealer'} v={s.dealer?.name} />
              </tbody></table>

              {pb && (
                <>
                  <h4 className="mt-2">
                    {isHindi ? 'मूल्य विवरण' : 'Price breakup'} {pb.taxClass ? (isHindi ? `(कर वर्ग ${pb.taxClass})` : `(tax class ${pb.taxClass})`) : ''}
                  </h4>
                  <table className="table"><tbody>
                    {pb.skuZoneCode && <Row k={isHindi ? 'SKU-ज़ोन कोड' : 'SKU-zone code'} v={pb.skuZoneCode} />}
                    <Row k={isHindi ? 'मूल्य' : 'Price'} v={fmtINR(pb.subtotal)} />
                    <Row k={`CGST @ ${(Number(pb.gstPercent || 0) / 2)}%`} v={fmtINR(pb.cgst)} />
                    <Row k={`SGST @ ${(Number(pb.gstPercent || 0) / 2)}%`} v={fmtINR(pb.sgst)} />
                    <Row k={isHindi ? `प्रासंगिक शुल्क @ ${pb.incidentalPercent ?? 0}%` : `Incidental charges @ ${pb.incidentalPercent ?? 0}%`} v={fmtINR(pb.incidental)} />
                    <Row k={isHindi ? 'TCS @ 1% (10 लाख से ऊपर)' : 'TCS @ 1% (above 10 Lakh)'} v={fmtINR(pb.tcs)} />
                    <Row k={isHindi ? 'देय शुद्ध मूल्य' : 'Net price to be paid'} v={fmtINR(pb.net)} />
                    <Row k={isHindi ? 'डीलर द्वारा घोषित मूल्य' : 'Dealer price declared'} v={s.dealerPriceDeclared != null ? fmtINR(s.dealerPriceDeclared) : '—'} />
                  </tbody></table>
                </>
              )}

              <h4 className="mt-2">{isHindi ? 'लाभार्थी' : 'Beneficiary'}</h4>
              <table className="table"><tbody>
                <Row k={isHindi ? 'नाम' : 'Name'} v={b.name} />
                <Row k={isHindi ? 'कैंटीन कार्ड' : 'Canteen card'} v={b.cardId} />
                <Row k={isHindi ? 'मोबाइल' : 'Mobile'} v={b.mobile} />
                <Row k={isHindi ? 'वेतन स्तर' : 'Pay level'} v={s.payLevel} />
                <Row k={isHindi ? 'डिलीवरी पता' : 'Delivery address'} v={[s.deliveryAddress?.address, s.deliveryAddress?.city, s.deliveryAddress?.state, s.deliveryAddress?.pinCode].filter(Boolean).join(', ')} />
              </tbody></table>

              <h4 className="mt-2">{isHindi ? 'दस्तावेज़' : 'Documents'}</h4>
              <table className="table"><tbody>
                {docs.length === 0 && <tr><td className="muted">{isHindi ? 'कोई दस्तावेज़ नहीं' : 'No documents'}</td></tr>}
                {docs.map((x, i) => <Row key={i} k={String(x.type || '').replace(/_/g, ' ')} v={fileLink(x.url, viewText)} />)}
                {s.loan?.isLoan && <Row k={isHindi ? 'ऋण स्वीकृति पत्र' : 'Loan sanction letter'} v={fileLink(s.loan.sanctionLetterUrl, viewText)} />}
              </tbody></table>

              <h4 className="mt-2">{isHindi ? 'लाभार्थी द्वारा भुगतान' : 'Payment by beneficiary'} ({s.paymentMethod || '—'})</h4>
              {t ? (
                <table className="table"><tbody>
                  <Row k={isHindi ? 'रसीद' : 'Receipt'} v={fileLink(demand.latestPayment?.receiptUrl || t.receiptUrl, viewText)} />
                  <Row k={isHindi ? 'बैंक / खाताधारक' : 'Bank / Account holder'} v={`${t.self?.bankName || '—'} / ${t.self?.accountHolder || '—'}`} />
                  <Row k={isHindi ? 'खाता सं. / IFSC' : 'Account no. / IFSC'} v={`${t.self?.accountNumber || '—'} / ${t.self?.ifsc || '—'}`} />
                  <Row k="UTR" v={t.self?.utrNumber} />
                  <Row k={isHindi ? 'राशि / दिनांक' : 'Amount / Date'} v={`${fmtINR(t.self?.amountPaid)} / ${t.self?.paymentDate || '—'}`} />
                  {t.loan && <Row k={isHindi ? 'ऋण: बैंक / UTR' : 'Loan: bank / UTR'} v={`${t.loan.bankName} / ${t.loan.utrNumber}`} />}
                  {t.loan && <Row k={isHindi ? 'ऋण: खाता / IFSC' : 'Loan: account / IFSC'} v={`${t.loan.accountNumber} / ${t.loan.ifsc}`} />}
                  {t.loan && <Row k={isHindi ? 'ऋण: राशि / दिनांक' : 'Loan: amount / date'} v={`${fmtINR(t.loan.amountPaid)} / ${t.loan.paymentDate || '—'}`} />}
                </tbody></table>
              ) : (
                <p className="small muted">
                  {demand.latestPayment
                    ? (isHindi ? `ऑनलाइन भुगतान ${demand.latestPayment.paymentNo || ''} (${demand.latestPayment.status})` : `Online payment ${demand.latestPayment.paymentNo || ''} (${demand.latestPayment.status})`)
                    : (isHindi ? 'कोई भुगतान दर्ज नहीं।' : 'No payment recorded.')}
                </p>
              )}

              <h4 className="mt-2">{isHindi ? 'सीएसडी द्वारा प्राप्त भुगतान' : 'Payment received by CSD'}</h4>
              {pd ? (
                <table className="table"><tbody>
                  <Row k={isHindi ? 'OR संख्या / दिनांक' : 'OR number / date'} v={`${pd.orNumber} / ${d8(pd.orDate)}`} />
                  <Row k={isHindi ? 'प्राप्त कुल राशि' : 'Total amount received'} v={fmtINR(pd.totalAmountReceived)} />
                  <Row k={isHindi ? 'सीएसडी बैंक संदर्भ' : 'CSD bank ref'} v={pd.bankRefNumber} />
                  <Row k={isHindi ? 'PO संख्या / दिनांक' : 'PO number / date'} v={`${pd.poNumber} / ${d8(pd.poDate)}`} />
                </tbody></table>
              ) : <p className="small muted">{isHindi ? 'लंबित — “सीएसडी द्वारा भुगतान प्राप्त” का उपयोग करें।' : 'Pending — use “Payment Received By CSD”.'}</p>}

              <h4 className="mt-2">{isHindi ? 'स्थानीय सप्लाई ऑर्डर' : 'Local Supply Order'}</h4>
              {s.supplyOrder?.docs ? (
                <table className="table"><tbody>
                  <Row k={isHindi ? 'सप्लाई ऑर्डर संख्या' : 'Supply order no.'} v={s.supplyOrder.no} />
                  <Row k={isHindi ? 'आधिकारिक रसीद' : 'Official Receipt'} v={fileLink(s.supplyOrder.docs.officialReceiptUrl, viewText)} />
                  <Row k={isHindi ? 'सप्लाई ऑर्डर' : 'Supply Order'} v={fileLink(s.supplyOrder.docs.supplyOrderUrl, viewText)} />
                  <Row k={isHindi ? 'प्राधिकार पत्र' : 'Authority Letter'} v={fileLink(s.supplyOrder.docs.authorityLetterUrl, viewText)} />
                </tbody></table>
              ) : <p className="small muted">{isHindi ? 'लंबित — “स्थानीय सप्लाई ऑर्डर अपलोड करें” का उपयोग करें।' : 'Pending — use “Upload Local Supply Order”.'}</p>}
            </>
          )}
        </div>
        <div className="csd-modal-footer justify-end">
          <button type="button" className="btn-depot-manual-close" onClick={onClose}>{isHindi ? 'बंद करें' : 'CLOSE'}</button>
        </div>
      </div>
    </div>
  );
}
