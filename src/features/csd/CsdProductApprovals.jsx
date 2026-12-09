import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, Eye, CheckCircle2, XCircle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import Modal from '../../components/common/Modal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import { ProductCell } from '../../components/common/ProductGrid.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { API_ORIGIN } from '../../config/env.js';
import {
  useGetProductApprovalsQuery,
  useGetProductApprovalSummaryQuery,
  useApproveProductMutation,
  useApproveProductsManyMutation,
  useRejectProductMutation,
} from '../../redux/api/productApprovalApi.js';
import { useTranslation } from '../../i18n/index.js';

const TYPE_CHIPS = [
  { key: '', label: 'All', labelHi: 'सभी' },
  { key: 'NEW', label: 'New products', labelHi: 'नए उत्पाद' },
  { key: 'UPDATE', label: 'Price & image updates', labelHi: 'मूल्य व छवि अपडेट' },
];

const Row = ({ label, children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 12, padding: '6px 0', borderBottom: '1px solid #edf0f6' }}>
    <span className="small muted">{label}</span>
    <span className="small">{children ?? '—'}</span>
  </div>
);

const Thumbs = ({ urls = [] }) =>
  urls.length ? (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {urls.slice(0, 8).map((u) => {
        const src = /^(?:https?:|data:|blob:)/i.test(u) ? u : `${API_ORIGIN}${u.startsWith('/') ? '' : '/'}${u}`;
        return (
          <img key={u} src={src} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid #dde3ee' }} />
        );
      })}
      {urls.length > 8 && <span className="micro muted">+{urls.length - 8} more</span>}
    </div>
  ) : (
    '—'
  );

/** what the OEM changed (UPDATE) or the main facts of a new product (NEW) */
function ReviewBody({ p }) {
  const { isHindi } = useTranslation();
  const ap = p.approval || {};
  const ch = ap.pendingChanges || {};
  if (ap.type === 'UPDATE') {
    return (
      <div>
        <p className="small" style={{ marginTop: 0 }}>
          {isHindi
            ? 'OEM ने एक लाइव उत्पाद का मूल्य / छवियां बदली हैं। आपके अनुमोदन तक उत्पाद प्रारूप (Draft) में रहेगा; अस्वीकृति पर यह अपने पुराने मानों के साथ वापस चला जाएगा।'
            : 'The OEM changed the price / images of a live product. The product is Draft until you approve; on rejection it goes back with its old values.'}
        </p>
        {ch.price !== undefined && <Row label={isHindi ? 'सीएसडी मूल्य' : 'CSD price'}>{formatCurrency(p.price)} → <b>{formatCurrency(ch.price)}</b></Row>}
        {ch.mrp !== undefined && <Row label={isHindi ? 'नागरिक MRP' : 'Civil MRP'}>{p.mrp ? formatCurrency(p.mrp) : '—'} → <b>{formatCurrency(ch.mrp)}</b></Row>}
        {(ch.statePrices || []).map((r) => (
          <Row key={r.state} label={isHindi ? `राज्य मूल्य - ${r.state}` : `State price - ${r.state}`}>
            {isHindi ? 'मूल' : 'Base'} {formatCurrency(r.basePrice)} · {isHindi ? 'विक्रय' : 'Sale'} <b>{formatCurrency(r.salePrice)}</b>{r.taxPercent ? ` · GST ${r.taxPercent}%` : ''}
          </Row>
        ))}
        {ch.images !== undefined && (
          <>
            <Row label={isHindi ? 'वर्तमान छवियां' : 'Current images'}><Thumbs urls={p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : []} /></Row>
            <Row label={isHindi ? 'नई छवियां' : 'New images'}><Thumbs urls={ch.images} /></Row>
          </>
        )}
        {Array.isArray(ch.colors) && (
          <Row label={isHindi ? 'रंग विकल्प' : 'Colour variants'}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ch.colors.map((c, idx) => (
                <div key={`${c.name}-${idx}`}>
                  <div className="micro font-semibold" style={{ marginBottom: 4 }}>{c.name}</div>
                  <Thumbs urls={c.images || []} />
                </div>
              ))}
            </div>
          </Row>
        )}
      </div>
    );
  }
  return (
    <div>
      <Row label={isHindi ? 'SKU / इंडेक्स' : 'SKU / Index'}>{p.indexNo || p.sku}</Row>
      <Row label={isHindi ? 'श्रेणी' : 'Category'}>{p.categoryId?.name}</Row>
      <Row label={isHindi ? 'वेरिएंट / ईंधन' : 'Variant / Fuel'}>{[p.variant, p.fuelType].filter(Boolean).join(' · ')}</Row>
      <Row label={isHindi ? 'AFD प्रकार' : 'AFD type'}>{p.afdType}</Row>
      <Row label={isHindi ? 'सीएसडी मूल्य' : 'CSD price'}>{formatCurrency(p.price)}</Row>
      <Row label={isHindi ? 'नागरिक MRP' : 'Civil MRP'}>{p.mrp ? formatCurrency(p.mrp) : '—'}</Row>
      <Row label="GST">{p.taxPercent !== undefined ? `${p.taxPercent}%` : '—'}</Row>
      <Row label={isHindi ? 'विवरण' : 'Description'}>{p.description}</Row>
      <Row label={isHindi ? 'छवियां' : 'Images'}><Thumbs urls={p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : []} /></Row>
    </div>
  );
}

export default function CsdProductApprovals() {
  const { isHindi } = useTranslation();
  const [tab, setTab] = useState('PENDING');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null); // product being reviewed
  const [mode, setMode] = useState(null); // 'approve' | 'reject'
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);

  const params = useMemo(() => {
    const p = { status: tab, page, limit: 15 };
    if (type) p.type = type;
    if (q.trim()) p.q = q.trim();
    return p;
  }, [tab, type, q, page]);

  const { data, isLoading, isFetching, refetch } = useGetProductApprovalsQuery(params);
  const { data: summary } = useGetProductApprovalSummaryQuery();
  const [approve, { isLoading: approving }] = useApproveProductMutation();
  const [approveMany, { isLoading: approvingMany }] = useApproveProductsManyMutation();
  const [reject, { isLoading: rejecting }] = useRejectProductMutation();

  const items = data?.items || [];
  const meta = data?.meta || {};

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 5000); };
  const closeReview = () => { setOpen(null); setMode(null); setText(''); setErr(''); };

  const doApprove = async (p, remarks) => {
    try {
      await approve({ id: p._id, remarks: remarks?.trim() || undefined }).unwrap();
      say(
        p.approval?.type === 'UPDATE'
          ? (isHindi ? `"${p.name}" का अपडेट स्वीकृत और लाइव हो गया।` : `Update of "${p.name}" approved and live.`)
          : (isHindi ? `"${p.name}" स्वीकृत - उत्पाद अब सक्रिय है।` : `"${p.name}" approved - product is now active.`)
      );
      closeReview();
    } catch (e) { setErr(getErrorMessage(e)); }
  };
  const doReject = async () => {
    if (text.trim().length < 3) return setErr(isHindi ? 'OEM को कारण बताएं (न्यूनतम 3 अक्षर)।' : 'Give the OEM a reason (min 3 characters).');
    try {
      await reject({ id: open._id, reason: text.trim() }).unwrap();
      say(isHindi ? `"${open.name}" अस्वीकृत किया गया। OEM को कारण बता दिया गया है।` : `"${open.name}" rejected. The OEM has been told why.`);
      closeReview();
    } catch (e) { setErr(getErrorMessage(e)); }
  };
  const doApproveAll = async () => {
    try {
      const r = await approveMany({ ids: items.map((i) => i._id) }).unwrap();
      say(
        isHindi
          ? `${r.approved} स्वीकृत${r.failed?.length ? `, ${r.failed.length} स्वीकृत नहीं हो सके` : ''}।`
          : `${r.approved} approved${r.failed?.length ? `, ${r.failed.length} could not be approved` : ''}.`
      );
    } catch (e) { say(getErrorMessage(e)); }
    setConfirmAll(false);
  };

  const columns = [
    {
      header: isHindi ? 'उत्पाद' : 'Product',
      accessor: 'name',
      render: (r) => <ProductCell product={r} />,
    },
    { header: 'OEM', accessor: 'oemId', render: (r) => r.oemId?.name || '—' },
    {
      header: isHindi ? 'अनुरोध' : 'Request',
      accessor: 'approval',
      render: (r) => (
        <div>
          <span className="badge status-badge">
            {r.approval?.type === 'UPDATE' ? (isHindi ? 'मूल्य / छवि अपडेट' : 'Price / image update') : (isHindi ? 'नया उत्पाद' : 'New product')}
          </span>
          {r.approval?.type === 'UPDATE' && r.approval?.pendingChanges?.price !== undefined && (
            <div className="micro">{formatCurrency(r.price)} → <b>{formatCurrency(r.approval.pendingChanges.price)}</b></div>
          )}
          {r.approval?.type !== 'UPDATE' && <div className="micro muted">{formatCurrency(r.price)}</div>}
        </div>
      ),
    },
    {
      header: tab === 'PENDING' ? (isHindi ? 'अनुरोधित' : 'Requested') : (isHindi ? 'समीक्षित' : 'Reviewed'),
      accessor: 'createdAt',
      render: (r) => <span className="small">{formatDate(tab === 'PENDING' ? r.approval?.requestedAt : r.approval?.reviewedAt || r.approval?.requestedAt, true)}</span>,
    },
    ...(tab === 'REJECTED' ? [{ header: isHindi ? 'कारण' : 'Reason', accessor: 'remarks', render: (r) => <span className="small">{r.approval?.remarks || '—'}</span> }] : []),
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (r) => (
        <div className="row gap-1">
          <Button size="sm" variant="outline" icon={Eye} onClick={() => { setOpen(r); setMode(null); }}>{isHindi ? 'समीक्षा करें' : 'Review'}</Button>
          {tab === 'PENDING' && <Button size="sm" icon={CheckCircle2} loading={approving} onClick={() => doApprove(r)}>{isHindi ? 'स्वीकृत करें' : 'Approve'}</Button>}
        </div>
      ),
    },
  ];

  const tabs = [
    { id: 'PENDING', label: isHindi ? 'अनुमोदन प्रतीक्षित' : 'Waiting for approval', badge: summary?.PENDING?.total },
    { id: 'REJECTED', label: isHindi ? 'अस्वीकृत' : 'Rejected', badge: summary?.REJECTED?.total },
    { id: 'APPROVED', label: isHindi ? 'स्वीकृत' : 'Approved', badge: summary?.APPROVED?.total },
  ];

  return (
    <div className="page-container">
      <PageHeader
        title={isHindi ? 'उत्पाद अनुमोदन' : 'Product Approvals'}
        subtitle={isHindi ? 'OEM द्वारा भेजे गए नए उत्पाद और मूल्य / छवि अपडेट। आपके अनुमोदन के बिना कुछ भी लाइव नहीं होता।' : 'New products and price / image updates sent by OEMs. Nothing goes live until you approve it.'}
        breadcrumbs={[{ label: isHindi ? 'सीएसडी मुख्यालय निदेशालय' : 'CSD-HO Directorate', href: '/csd/dashboard' }, { label: isHindi ? 'उत्पाद अनुमोदन' : 'Product Approvals' }]}
        actions={<Button variant="outline" icon={RefreshCw} onClick={refetch} loading={isFetching}>{isHindi ? 'रीफ़्रेश करें' : 'Refresh'}</Button>}
      />

      {toast && <div className="alert-banner success small mb-2" role="status">{toast}</div>}

      <Card>
        <Tabs tabs={tabs} activeTab={tab} onChange={(t) => { setTab(t); setPage(1); }} />

        <div className="row gap-1 flex-wrap align-center" style={{ margin: '12px 0' }}>
          {TYPE_CHIPS.map((c) => {
            const lbl = isHindi ? c.labelHi : c.label;
            return (
              <button key={c.key} type="button" className={`btn sm ${type === c.key ? 'primary' : 'out'}`} onClick={() => { setType(c.key); setPage(1); }}>
                {summary && c.key ? `${lbl} (${summary[tab]?.[c.key] ?? 0})` : lbl}
              </button>
            );
          })}
          <div className="bar-search" style={{ marginLeft: 'auto' }}>
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={isHindi ? 'उत्पाद, SKU खोजें…' : 'Search product, SKU…'} debounceMs={300} />
          </div>
          {tab === 'PENDING' && items.length > 1 && (
            <Button size="sm" icon={CheckCircle2} onClick={() => setConfirmAll(true)}>{isHindi ? `प्रदर्शित सभी स्वीकृत करें (${items.length})` : `Approve all shown (${items.length})`}</Button>
          )}
        </div>

        <DataTable
          columns={columns}
          data={items}
          loading={isLoading}
          emptyTitle={tab === 'PENDING' ? (isHindi ? 'अनुमोदन के लिए कुछ लंबित नहीं' : 'Nothing is waiting for approval') : (isHindi ? 'यहां कोई उत्पाद नहीं' : 'No products here')}
          emptyText={tab === 'PENDING' ? (isHindi ? 'OEM से नए उत्पाद और मूल्य / छवि अपडेट यहां दिखाई देंगे।' : 'New products and price / image updates from OEMs will appear here.') : (isHindi ? 'इस दृश्य से कुछ भी मेल नहीं खाया।' : 'Nothing matched this view.')}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / 15) || 1,
            totalItems: meta.total ?? items.length,
            pageSize: 15,
            onPageChange: setPage,
          }}
        />
      </Card>

      <Modal
        isOpen={Boolean(open)}
        onClose={closeReview}
        title={open ? `${open.approval?.type === 'UPDATE' ? (isHindi ? 'अपडेट की समीक्षा' : 'Review update') : (isHindi ? 'नए उत्पाद की समीक्षा' : 'Review new product')}: ${open.name}` : ''}
        subtitle={open ? `${open.oemId?.name || 'OEM'} · ${open.indexNo || open.sku}` : ''}
        maxWidth="720px"
        footer={
          open && open.approval?.status === 'PENDING' ? (
            <div className="modal-footer-btns">
              {!mode && (
                <>
                  <Button variant="danger" icon={XCircle} onClick={() => { setMode('reject'); setErr(''); }}>{isHindi ? 'अस्वीकार करें' : 'Reject'}</Button>
                  <Button icon={CheckCircle2} loading={approving} onClick={() => doApprove(open)}>{isHindi ? 'स्वीकृत करें' : 'Approve'}</Button>
                </>
              )}
              {mode === 'reject' && (
                <>
                  <Button variant="outline" onClick={() => setMode(null)} disabled={rejecting}>{isHindi ? 'वापस' : 'Back'}</Button>
                  <Button variant="danger" loading={rejecting} onClick={doReject}>{isHindi ? 'अस्वीकृति की पुष्टि करें' : 'Confirm reject'}</Button>
                </>
              )}
            </div>
          ) : (
            <Button variant="outline" onClick={closeReview}>{isHindi ? 'बंद करें' : 'Close'}</Button>
          )
        }
      >
        {open && (
          <div>
            {err && <div className="alert-banner danger small mb-2" role="alert">{err}</div>}
            <ReviewBody p={open} />
            {open.approval?.status === 'REJECTED' && <Row label={isHindi ? 'अस्वीकृति कारण' : 'Rejection reason'}>{open.approval.remarks}</Row>}
            {mode === 'reject' && (
              <div className="form-group" style={{ marginTop: 14 }}>
                <label className="form-label" htmlFor="rej-reason">{isHindi ? 'OEM के लिए कारण *' : 'Reason for the OEM *'}</label>
                <textarea id="rej-reason" className="form-control" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={isHindi ? 'OEM को क्या सुधारना चाहिए?' : 'What should the OEM correct?'} />
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmAll}
        onClose={() => setConfirmAll(false)}
        onConfirm={doApproveAll}
        loading={approvingMany}
        variant="primary"
        title={isHindi ? 'प्रदर्शित सभी स्वीकृत करें?' : 'Approve all shown?'}
        message={isHindi ? `इस पृष्ठ पर ${items.length} अनुरोध स्वीकृत किए जाएंगे। नए उत्पाद लाइव हो जाएंगे और मूल्य / छवि अपडेट लागू हो जाएंगे।` : `${items.length} request(s) on this page will be approved. New products go live and price / image updates are applied.`}
        confirmLabel={isHindi ? 'सभी स्वीकृत करें' : 'Approve all'}
      />
    </div>
  );
}
