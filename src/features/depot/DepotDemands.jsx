import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import DepotDemandActions from './DepotDemandActions.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { fmtINR, upper, hasPaymentDetails, hasSupplyOrderDocs } from '../../utils/demandStatus.js';
import { useTranslation } from '../../i18n/index.js';

const TABS = [
  { key: 'all', label: 'All', labelHi: 'सभी', test: () => true },
  { key: 'approval', label: 'To approve', labelHi: 'अनुमोदन हेतु', test: (d) => upper(d.status) === 'CREATED' },
  { key: 'payment', label: 'Awaiting payment', labelHi: 'भुगतान प्रतीक्षित', test: (d) => upper(d.status) === 'APPROVED' },
  { key: 'pending', label: 'To verify', labelHi: 'सत्यापन हेतु', test: (d) => upper(d.status) === 'PROCESSING' },
  { key: 'issued', label: 'Supply order issued', labelHi: 'सप्लाई ऑर्डर जारी', test: (d) => ['SUPPLY_ORDER_ISSUED', 'COMPLETED'].includes(upper(d.status)) },
  { key: 'rejected', label: 'Rejected / Refunded', labelHi: 'अस्वीकृत / रिफंड', test: (d) => ['REJECTED', 'REFUNDED'].includes(upper(d.status)) },
];

export default function DepotDemands() {
  const { t, locale, isHindi } = useTranslation();
  const { data, isLoading, isFetching, refetch } = useGetDemandsQuery();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [sort, setSort] = useState('newest');

  const demands = data?.items || [];

  const rows = useMemo(() => {
    const tabObj = TABS.find((x) => x.key === tab) || TABS[0];
    const needle = debouncedQ.trim().toLowerCase();
    return demands
      .filter(tabObj.test)
      .filter((d) => {
        if (!needle) return true;
        return [
          d.demandNo,
          d.supplyOrderNo,
          d.productSnapshot?.name,
          d.beneficiaryId?.name,
          d.userId?.name,
          d.beneficiaryId?.cardId,
          d.dealerId?.name,
          d.urcId?.name,
        ].some((v) => String(v || '').toLowerCase().includes(needle));
      })
      .sort((a, b) => {
        const diff = new Date(b.createdAt) - new Date(a.createdAt);
        return sort === 'newest' ? diff : -diff;
      });
  }, [demands, tab, debouncedQ, sort]);

  const columns = [
    {
      header: isHindi ? 'मांग' : 'Demand',
      render: (d) => (
        <div className="cell-stack">
          <Link className="link nowrap" style={{ fontWeight: 700 }} to={`/depot/demands/${d._id || d.id}`}>
            {d.demandNo || String(d._id).slice(-8).toUpperCase()}
          </Link>
          <small>{d.createdAt ? new Date(d.createdAt).toLocaleDateString(locale) : '—'}</small>
        </div>
      ),
    },
    {
      header: isHindi ? 'उत्पाद / लाभार्थी' : 'Item',
      render: (d) => (
        <div className="cell-stack" style={{ minWidth: 150 }}>
          <strong>{d.productSnapshot?.name || d.productId?.name || '—'}</strong>
          <small>{d.beneficiaryId?.name || d.userId?.name || d.beneficiaryId?.cardId || '—'}</small>
        </div>
      ),
    },
    { header: t('common.amount'), render: (d) => <span className="nowrap" style={{ fontWeight: 600 }}>{fmtINR(d.totalAmount)}</span> },
    { header: t('common.status'), render: (d) => <StatusBadge status={d.status} /> },
    {
      header: isHindi ? 'चेकलिस्ट' : 'Checklist',
      render: (d) => (
        <ul className="pill-steps nowrap">
          <li className={['PAID', 'PENDING_VERIFICATION'].includes(upper(d.paymentStatus)) ? 'ok' : ''}>
            {['PAID', 'PENDING_VERIFICATION'].includes(upper(d.paymentStatus)) ? '✓' : '○'} {isHindi ? 'भुगतान' : 'Payment'}
          </li>
          <li className={hasPaymentDetails(d) ? 'ok' : ''}>{hasPaymentDetails(d) ? '✓' : '○'} {isHindi ? 'रसीद दर्ज' : 'Receipt recorded'}</li>
          <li className={hasSupplyOrderDocs(d) ? 'ok' : ''}>{hasSupplyOrderDocs(d) ? '✓' : '○'} {isHindi ? 'सप्लाई ऑर्डर' : 'Supply order'}</li>
        </ul>
      ),
    },
    { header: t('common.actions'), render: (d) => <DepotDemandActions demand={d} onChanged={refetch} /> },
  ];

  return (
    <div className="depot-demands-page">
      <PageHeader
        title={t('portals.depot.demandsTitle')}
        subtitle={isHindi ? 'पहले नई मांग की जांच करें और भुगतान खोलने हेतु स्वीकृत करें। लाभार्थी के भुगतान के बाद भुगतान दर्ज करें, लोकल सप्लाई ऑर्डर अपलोड करें और पुनः स्वीकृति दें।' : 'First scrutinise a new demand and approve it to open payment. After the beneficiary pays, record the payment, upload the Local Supply Order and approve again.'}
        actions={
          <button className="btn out sm" onClick={refetch} disabled={isFetching} title={t('common.refresh')}>
            <RefreshCw size={14} /> {t('common.refresh')}
          </button>
        }
      />

      <div className="toolbar">
        <div className="seg" role="tablist">
          {TABS.map((tObj) => (
            <button key={tObj.key} role="tab" aria-selected={tab === tObj.key} className={tab === tObj.key ? 'on' : ''} onClick={() => setTab(tObj.key)}>
              {isHindi ? tObj.labelHi : tObj.label}<span className="n">{demands.filter(tObj.test).length}</span>
            </button>
          ))}
        </div>
        <span className="spacer" />
        <label className="field-inline">
          <Search size={15} />
          <input className="form-control" placeholder={isHindi ? 'मांग, उत्पाद या लाभार्थी खोजें' : 'Search demand, item or beneficiary'} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="form-control" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('common.sortBy')}>
          <option value="newest">{isHindi ? 'नवीनतम पहले' : 'Newest first'}</option>
          <option value="oldest">{isHindi ? 'सबसे पुराना पहले' : 'Oldest first'}</option>
        </select>
      </div>

      <DataTable columns={columns} data={rows} loading={isLoading} emptyTitle={isHindi ? 'यहां कोई मांग नहीं है' : 'No demands here'} emptyText={isHindi ? 'इस चरण की मांगें यहां दिखाई देंगी।' : 'Demands in this stage will appear here.'} />
    </div>
  );
}
export { DepotDemands };
