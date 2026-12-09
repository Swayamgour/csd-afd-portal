import React, { useState } from 'react';
import { RefreshCw, Download, CheckCircle2, AlertCircle, Phone, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import Modal from '../../components/common/Modal.jsx';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { useDownloadFileMutation } from '../../redux/api/fileApi.js';
import { useTranslation } from '../../i18n/index.js';

const DOCS = [
  { key: 'official-receipt', urlField: 'officialReceiptUrl', atField: 'officialReceiptAt', label: 'Official Receipt', labelHi: 'आधिकारिक रसीद' },
  { key: 'supply-order', urlField: 'supplyOrderUrl', atField: 'supplyOrderAt', label: 'Supply Order', labelHi: 'सप्लाई ऑर्डर' },
  { key: 'authority-letter', urlField: 'authorityLetterUrl', atField: 'authorityLetterAt', label: 'Authority Letter', labelHi: 'प्राधिकरण पत्र' },
];

const extOf = (url = '') => {
  const m = /\.[a-zA-Z0-9]{2,5}$/.exec(String(url).split('?')[0]);
  return m ? m[0] : '.pdf';
};

const fmtMoney = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
const pretty = (v) => (v ? String(v).replace(/_/g, ' ') : '—');

// Beneficiary details: name comes from beneficiary profile or linked user, card/entitlement from beneficiaryId
const personOf = (r) => ({
  name: r.beneficiaryId?.name || r.beneficiaryId?.fullName || r.userId?.name || 'Applicant',
  mobile: r.userId?.mobile || r.deliveryAddress?.mobile || '',
  email: r.userId?.email || '',
  cardId: r.beneficiaryId?.cardId || r.beneficiaryId?.serviceNumber || '',
  category: r.beneficiaryId?.entitlement || r.beneficiaryId?.category || '',
});

const Field = ({ label, children }) => (
  <div style={{ minWidth: 0 }}>
    <div className="micro muted">{label}</div>
    <div className="font-semibold" style={{ wordBreak: 'break-word' }}>{children || '—'}</div>
  </div>
);

const Section = ({ title, children }) => (
  <section style={{ marginBottom: 16 }}>
    <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>{title}</h4>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      {children}
    </div>
  </section>
);

export default function UrcDemands() {
  const { t, locale, isHindi } = useTranslation();
  const [downloadFile] = useDownloadFileMutation();
  const { data: demandsData, isLoading: loading, isFetching, refetch } = useGetDemandsQuery();

  const [busyKey, setBusyKey] = useState(null); // `${demandId}:${docKey|all}`
  const [msg, setMsg] = useState(null);
  const [selected, setSelected] = useState(null); // demand shown in the detail modal

  const demands = Array.isArray(demandsData?.items)
    ? demandsData.items
    : Array.isArray(demandsData)
      ? demandsData
      : [];

  const downloadDoc = (r, doc) =>
    downloadFile({
      url: `/demands/${r._id}/supply-order-docs/${doc.key}`,
      filename: `${r.demandNo || r._id}-${doc.key}${extOf(r.supplyOrderDocs?.[doc.urlField])}`,
    }).unwrap();

  const handleDownload = async (r, doc) => {
    setBusyKey(`${r._id}:${doc.key}`);
    setMsg(null);
    try {
      await downloadDoc(r, doc);
      await refetch(); // status may have become COMPLETED
    } catch (e) {
      setMsg({ type: 'error', text: e?.data?.message || e?.message || `Could not download ${doc.label}.` });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadAll = async (r) => {
    setBusyKey(`${r._id}:all`);
    setMsg(null);
    const failedDocs = [];
    let successCount = 0;
    try {
      for (const doc of DOCS) {
        try {
          // one after another so the browser does not block multiple downloads
          // eslint-disable-next-line no-await-in-loop
          await downloadDoc(r, doc);
          successCount++;
        } catch (err) {
          failedDocs.push(`${doc.label}: ${err.message || 'Download failed'}`);
        }
      }
      await refetch();
      if (failedDocs.length === 0) {
        setMsg({ type: 'success', text: `All ${successCount} documents of ${r.demandNo || 'the demand'} downloaded successfully.` });
      } else if (successCount > 0) {
        setMsg({ type: 'warning', text: `Downloaded ${successCount} documents. Failed (${failedDocs.length}): ${failedDocs.join('; ')}` });
      } else {
        setMsg({ type: 'error', text: `Could not download documents: ${failedDocs.join('; ')}` });
      }
    } catch (e) {
      setMsg({ type: 'error', text: e?.message || 'Could not download all documents.' });
      refetch();
    } finally {
      setBusyKey(null);
    }
  };

  const columns = [
    {
      header: t('beneficiary.demands.demandNo'),
      accessor: 'demandNo',
      render: (r) => <span className="font-semibold text-brand">{r.demandNo || r._id}</span>,
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'userId',
      render: (r) => {
        const p = personOf(r);
        return (
          <div>
            <span className="font-semibold block">{p.name}</span>
            {p.mobile && (
              <span className="micro muted row align-center gap-1">
                <Phone size={12} aria-hidden /> {p.mobile}
              </span>
            )}
            {p.cardId && <span className="micro muted block">{isHindi ? 'कार्ड:' : 'Card:'} {p.cardId}</span>}
          </div>
        );
      },
    },
    {
      header: isHindi ? 'वाहन / उत्पाद' : 'Vehicle / Item',
      accessor: 'productSnapshot',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.productSnapshot?.name || r.productId?.name || 'AFD Product'}</span>
          <span className="micro muted">
            {isHindi ? 'मात्रा:' : 'Qty:'} {r.quantity || 1}
            {r.selectedColor ? ` · ${r.selectedColor}` : ''}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'डिलीवरी / डिपो' : 'Delivery / Depot',
      accessor: 'deliveryAddress',
      render: (r) => (
        <div>
          <span className="block">
            {[r.deliveryAddress?.city, r.deliveryAddress?.state || r.state].filter(Boolean).join(', ') || '—'}
          </span>
          <span className="micro muted block">{isHindi ? 'डिपो:' : 'Depot:'} {r.depotId?.name || '—'}</span>
          <span className="micro muted block">{isHindi ? 'डीलर:' : 'Dealer:'} {r.dealerId?.name || '—'}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Price',
      accessor: 'totalAmount',
      render: (r) => fmtMoney(r.totalAmount),
    },
    {
      header: isHindi ? 'भुगतान' : 'Payment',
      accessor: 'paymentStatus',
      render: (r) => (
        <div>
          <span className="font-semibold block">{pretty(r.paymentStatus)}</span>
          <span className="micro muted">{pretty(r.paymentMethod)}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'सप्लाई ऑर्डर / तिथि' : 'Supply Order / Date',
      accessor: 'supplyOrderNo',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.supplyOrderNo || '—'}</span>
          <span className="micro muted">{isHindi ? 'दिनांक:' : 'Created:'} {fmtDate(r.createdAt)}</span>
        </div>
      ),
    },
    { header: t('common.status'), accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    {
      header: isHindi ? 'सप्लाई ऑर्डर दस्तावेज़' : 'Supply Order Documents',
      accessor: 'supplyOrderDocs',
      render: (r) => {
        const docs = r.supplyOrderDocs || {};
        const available = ['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(r.status) && DOCS.every((d) => docs[d.urlField]);
        if (!available) return <span className="micro muted">{isHindi ? 'अभी जारी नहीं हुआ' : 'Not issued yet'}</span>;

        const downloads = docs.downloads || {};
        const doneCount = DOCS.filter((d) => downloads[d.atField]).length;

        return (
          <div>
            <div className="row gap-1 flex-wrap mb-1">
              {DOCS.map((doc) => {
                const done = Boolean(downloads[doc.atField]);
                return (
                  <Button
                    key={doc.key}
                    variant="outline"
                    size="sm"
                    icon={done ? CheckCircle2 : Download}
                    loading={busyKey === `${r._id}:${doc.key}`}
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(r, doc)}
                  >
                    {isHindi ? doc.labelHi : doc.label}
                  </Button>
                );
              })}
              {r.status !== 'COMPLETED' && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={Download}
                  loading={busyKey === `${r._id}:all`}
                  disabled={Boolean(busyKey)}
                  onClick={() => handleDownloadAll(r)}
                >
                  {isHindi ? 'सभी डाउनलोड करें' : 'Download all'}
                </Button>
              )}
            </div>
            <span className="micro muted">
              {r.status === 'COMPLETED' ? (isHindi ? 'सभी दस्तावेज़ डाउनलोड · पूर्ण' : 'All documents downloaded · Completed') : (isHindi ? `${doneCount}/3 डाउनलोड` : `${doneCount}/3 downloaded`)}
            </span>
          </div>
        );
      },
    },
    {
      header: t('common.details'),
      accessor: '_details',
      render: (r) => (
        <Button variant="outline" size="sm" icon={Eye} onClick={() => setSelected(r)}>
          {t('common.view')}
        </Button>
      ),
    },
  ];

  const sel = selected;
  const selPerson = sel ? personOf(sel) : null;

  return (
    <div className="urc-demands-page">
      <PageHeader
        title={t('portals.urc.demandsTitle')}
        subtitle={isHindi ? 'यूनिट अधिकारियों और सेवा कर्मियों द्वारा जमा किए गए आवेदन' : 'Applications submitted by unit officers and service personnel'}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {t('common.refresh')}
          </Button>
        }
      />

      {msg && (
        <div
          className={`alert-banner ${msg.type === 'error' ? 'error' : 'success'} small mb-2 row align-center gap-1`}
          role="alert"
        >
          {msg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{msg.text}</span>
        </div>
      )}

      <Card>
        <DataTable columns={columns} data={demands} loading={loading} />
      </Card>

      {sel && (
        <Modal
          isOpen
          onClose={() => setSelected(null)}
          title={`${isHindi ? 'मांग' : 'Demand'} ${sel.demandNo || sel._id}`}
          subtitle={sel.statusLabel || pretty(sel.status)}
          maxWidth="820px"
        >
          <Section title={isHindi ? 'लाभार्थी' : 'Beneficiary'}>
            <Field label={t('common.name')}>{selPerson.name}</Field>
            <Field label={isHindi ? 'फ़ोन' : 'Phone'}>{selPerson.mobile}</Field>
            <Field label={t('checkout.beneficiaryCard.email')}>{selPerson.email}</Field>
            <Field label={isHindi ? 'कार्ड आईडी' : 'Card ID'}>{selPerson.cardId}</Field>
            <Field label={t('common.category')}>{selPerson.category}</Field>
            <Field label={t('checkout.beneficiaryCard.username')}>{sel.userId?.username}</Field>
          </Section>

          <Section title={isHindi ? 'वाहन / उत्पाद' : 'Vehicle / Item'}>
            <Field label={t('common.name')}>{sel.productSnapshot?.name || sel.productId?.name}</Field>
            <Field label="SKU">{sel.productSnapshot?.sku || sel.productId?.sku}</Field>
            <Field label={isHindi ? 'मात्रा' : 'Quantity'}>{sel.quantity}</Field>
            <Field label={t('checkout.successPage.colorLabel')}>{sel.selectedColor}</Field>
            <Field label={isHindi ? 'इकाई मूल्य' : 'Unit price'}>{fmtMoney(sel.unitPrice)}</Field>
            <Field label={isHindi ? 'कुल राशि' : 'Total amount'}>{fmtMoney(sel.totalAmount)}</Field>
          </Section>

          <Section title={isHindi ? 'डिलीवरी पता' : 'Delivery Address'}>
            <Field label={t('common.address')}>{sel.deliveryAddress?.address}</Field>
            <Field label={isHindi ? 'शहर' : 'City'}>{sel.deliveryAddress?.city}</Field>
            <Field label={t('checkout.beneficiaryCard.state')}>{sel.deliveryAddress?.state || sel.state}</Field>
            <Field label={t('checkout.additionalInfo.pincode')}>{sel.deliveryAddress?.pinCode}</Field>
            <Field label={isHindi ? 'मोबाइल' : 'Mobile'}>{sel.deliveryAddress?.mobile}</Field>
          </Section>

          <Section title={isHindi ? 'डिपो / डीलर / यूआरसी' : 'Depot / Dealer / URC'}>
            <Field label={t('checkout.beneficiaryCard.depot')}>{sel.depotId ? `${sel.depotId.name} (${sel.depotId.code})` : ''}</Field>
            <Field label={isHindi ? 'डीलर' : 'Dealer'}>{sel.dealerId ? `${sel.dealerId.name} (${sel.dealerId.code})` : ''}</Field>
            <Field label={isHindi ? 'डीलर फ़ोन' : 'Dealer phone'}>{sel.dealerId?.phone}</Field>
            <Field label={isHindi ? 'डीलर ईमेल' : 'Dealer email'}>{sel.dealerId?.email}</Field>
            <Field label={t('checkout.beneficiaryCard.urc')}>{sel.urcId ? `${sel.urcId.name} (${sel.urcId.code})` : ''}</Field>
          </Section>

          <Section title={isHindi ? 'भुगतान' : 'Payment'}>
            <Field label={isHindi ? 'माध्यम' : 'Method'}>{pretty(sel.paymentMethod)}</Field>
            <Field label={t('common.status')}>{pretty(sel.paymentStatus)}</Field>
            <Field label={isHindi ? 'भुगतान संख्या' : 'Payment No'}>{sel.latestPayment?.paymentNo || sel.payments?.[0]?.paymentNo}</Field>
            <Field label={isHindi ? 'UTR / लेनदेन आईडी' : 'UTR / Txn ID'}>{sel.latestPayment?.gatewayTxnId || sel.payments?.[0]?.gatewayTxnId || sel.paymentDetails?.bankRefNumber}</Field>
            <Field label={isHindi ? 'भुगतान समय' : 'Paid at'}>{fmtDateTime(sel.latestPayment?.paidAt || sel.payments?.[0]?.paidAt)}</Field>
            <Field label={isHindi ? 'OR संख्या' : 'OR number'}>{[sel.paymentDetails?.orNumber, sel.paymentDetails?.orDate].filter(Boolean).join(' · ')}</Field>
            <Field label={isHindi ? 'ऋण (लोन)' : 'Loan'}>{sel.loan?.isLoan ? `${t('common.yes')} · ${fmtMoney(sel.loan.loanAmount)} · ${sel.loan.bankName}` : t('common.no')}</Field>
          </Section>

          <Section title={isHindi ? 'सप्लाई ऑर्डर एवं समयरेखा' : 'Supply Order & Timeline'}>
            <Field label={isHindi ? 'सप्लाई ऑर्डर संख्या' : 'Supply Order No'}>{sel.supplyOrderNo}</Field>
            <Field label={isHindi ? 'निर्मित' : 'Created'}>{fmtDateTime(sel.createdAt)}</Field>
            <Field label={isHindi ? 'सप्लाई ऑर्डर जारी' : 'Supply order issued'}>{fmtDateTime(sel.supplyOrderIssuedAt)}</Field>
            <Field label={isHindi ? 'पूर्ण' : 'Completed'}>{fmtDateTime(sel.completedAt)}</Field>
          </Section>

          {Array.isArray(sel.statusHistory) && sel.statusHistory.length > 0 && (
            <section>
              <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>{isHindi ? 'स्थिति इतिहास' : 'Status History'}</h4>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {sel.statusHistory.map((h, i) => (
                  <li key={h._id || i} className="small" style={{ marginBottom: 4 }}>
                    <b>{pretty(h.to)}</b> · <span className="muted">{fmtDateTime(h.at)}</span>
                    {h.note ? <div className="micro muted">{h.note}</div> : null}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </Modal>
      )}
    </div>
  );
}