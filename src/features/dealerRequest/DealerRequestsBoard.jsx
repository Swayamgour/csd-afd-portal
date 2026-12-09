import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Plus, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import { useGetDealerRequestsQuery } from '../../redux/api/dealerRequestApi.js';
import { statusMeta, fmtDateTime } from './dealerRequestUtils.js';
import { useTranslation } from '../../i18n/index.js';

export default function DealerRequestsBoard({ title, subtitle, breadcrumbs, tabs, onNew, newLabel = 'New dealer request', showOem = false, showDepot = false, detailBasePath }) {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const basePath = (detailBasePath || pathname).replace(/\/$/, '');

  const [tab, setTab] = useState(tabs[0].id);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const active = tabs.find((t) => t.id === tab) || tabs[0];
  const params = useMemo(() => {
    const p = { page, limit: 15 };
    if (active.statuses) p.status = active.statuses;
    if (q.trim()) p.q = q.trim();
    return p;
  }, [active, q, page]);

  const { data, isLoading } = useGetDealerRequestsQuery(params);
  const items = data?.items || [];
  const meta = data?.meta || {};

  const openDetail = (r) => {
    if (r?._id) navigate(`${basePath}/${r._id}`);
  };

  const columns = [
    {
      header: isHindi ? 'अनुरोध' : 'Request',
      accessor: 'requestNo',
      render: (r) => (
        <div>
          <span className="font-semibold text-brand block">{r.requestNo}</span>
          <span className="micro muted">{fmtDateTime(r.createdAt)}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'प्रस्तावित डीलर' : 'Proposed Dealer',
      accessor: 'dealer',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.dealer?.name}</span>
          <span className="micro muted">{[r.dealer?.city, r.dealer?.state].filter(Boolean).join(', ') || '—'}</span>
          {r.dealer?.phone && <span className="micro muted block">{r.dealer.phone}</span>}
        </div>
      ),
    },
    ...(showOem ? [{ header: 'OEM', accessor: 'oemId', render: (r) => r.oemId?.name || '—' }] : []),
    ...(showDepot ? [{ header: isHindi ? 'डिपो' : 'Depot', accessor: 'depotId', render: (r) => r.depotId?.name || '—' }] : []),
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => {
        const m = statusMeta(r.status);
        return (
          <div>
            <Badge variant={m.variant}>{isHindi ? m.labelHi || m.label : m.label}</Badge>
          </div>
        );
      },
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: '_id',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          icon={Eye}
          onClick={(e) => {
            e.stopPropagation();
            openDetail(r);
          }}
        >
          {isHindi ? 'खोलें' : 'Open'}
        </Button>
      ),
    },
  ];

  return (
    <div className="dealer-requests-page">
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {onNew && <Button size="sm" icon={Plus} onClick={onNew}>{newLabel}</Button>}
          </>
        }
      />

      <Tabs tabs={tabs.map((t) => ({ id: t.id, label: t.label }))} activeTab={tab} onChange={(id) => { setTab(id); setPage(1); }} />

      <Card>
        <div className="fld" style={{ maxWidth: 360, marginBottom: 12 }}>
          <Search size={16} className="fld-icon" aria-hidden />
          <input
            type="search"
            placeholder={isHindi ? 'अनुरोध सं., डीलर नाम, शहर खोजें…' : 'Search request no, dealer name, city…'}
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            aria-label={isHindi ? 'डीलर अनुरोध खोजें' : 'Search dealer requests'}
          />
        </div>
        <DataTable
          columns={columns}
          data={items}
          loading={isLoading}
          emptyTitle={isHindi ? 'कोई डीलर अनुरोध नहीं' : 'No dealer requests'}
          emptyText={isHindi ? 'इस टैब में दिखाने के लिए कुछ नहीं है।' : 'Nothing to show in this tab.'}
          onRowClick={openDetail}
          pagination={{ page: meta.page || page, totalPages: meta.pages || 1, totalItems: meta.total, onPageChange: setPage }}
        />
      </Card>
    </div>
  );
}
