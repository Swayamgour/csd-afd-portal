import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Warehouse, CheckCircle2, Plus, Edit2, Eye, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Button from '../../components/common/Button.jsx';
import { useGetUrcsQuery, useUpdateUrcMutation } from '../../redux/api/orgApi.js';
import Loader from '../../components/common/Loader.jsx';

export default function CsdUrcs() {
  const navigate = useNavigate();
  const location = useLocation();

  const { data: urcs = [], isLoading: loading, isFetching: refreshing, refetch } = useGetUrcsQuery();
  const [updateUrc] = useUpdateUrcMutation();

  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  useEffect(() => {
    if (location.state?.toast) {
      showToast(location.state.toast);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleToggleStatus = async (urc) => {
    try {
      const nextActive = !urc.active;
      await updateUrc({
        id: urc._id || urc.id,
        active: nextActive,
      }).unwrap();
      showToast(`URC "${urc.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`);
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || 'Failed to toggle status'));
    }
  };

  const filteredUrcs = urcs.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const depotName = u.depotId?.name || '';
    const depotCode = u.depotId?.code || '';
    const officerName = u.person || u.userId?.name || '';
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.code || '').toLowerCase().includes(q) ||
      (u.city || '').toLowerCase().includes(q) ||
      (u.state || '').toLowerCase().includes(q) ||
      depotName.toLowerCase().includes(q) ||
      depotCode.toLowerCase().includes(q) ||
      officerName.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: 'Station Canteen (URC)',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="csd-row-title">{row.name}</strong>
          <span className="csd-subtext-muted">
            <Warehouse size={12} color="#0d9488" />
            Parent Depot: <strong>{row.depotId?.name || 'Attached Depot'}</strong>
            {row.depotId?.code ? ` (${row.depotId.code})` : ''}
          </span>
        </div>
      ),
    },
    {
      header: 'URC Code',
      accessor: 'code',
      render: (row) => (
        <span className="csd-code-badge">
          {row.code}
        </span>
      ),
    },
    {
      header: 'Location / State',
      accessor: 'city',
      render: (row) => (
        <div>
          <span className="csd-loc-primary">{row.city || row.depotId?.city || '—'}</span>
          <span className="csd-loc-secondary">{row.state || row.depotId?.state || ''}</span>
        </div>
      ),
    },
    {
      header: 'Officer-in-Charge / Contact',
      accessor: 'person',
      render: (row) => (
        <div>
          <span className="csd-contact-name">{row.person || row.userId?.name || '—'}</span>
          <span className="csd-contact-phone">{row.phone || row.userId?.mobile || row.email || row.userId?.email || ''}</span>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'active',
      render: (row) => (
        <span className={row.active ? 'csd-badge-active' : 'csd-badge-inactive'}>
          {row.active ? 'ACTIVE' : 'INACTIVE'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`/csd/urcs/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title="Inspect URC"
          >
            <Eye size={13} /> View
          </button>
          <button
            type="button"
            onClick={() => navigate(`/csd/urcs/${row._id || row.id}/edit`)}
            className="csd-btn-action-edit"
            title="Edit Details"
          >
            <Edit2 size={13} /> Edit
          </button>
          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className={row.active ? 'csd-btn-action-delete' : 'csd-btn-action-view'}
          >
            {row.active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="csd-module-page">
      {toastMessage && (
        <div className="portal-toast-fixed">
          <CheckCircle2 size={18} />
          {toastMessage}
        </div>
      )}

      <PageHeader
        title="Unit Run Canteen (URC) Management"
        subtitle="Military station delivery checkpoints affiliated with Regional CSD Supply Depots"
        breadcrumbs={[{ label: 'Catalog Master', href: '/csd/products' }, { label: 'URCs' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? 'Syncing...' : 'Sync URCs'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/urcs/new')}>
              <Plus size={14} className="mr-xs" /> Add New URC
            </Button>
          </div>
        }
      />

      <Card
        title="Operational URC Roster"
        subtitle="Base and station canteens authorized for beneficiary order receipt and completion"
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder="Search URC name, code, depot..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filteredUrcs}
          loading={loading}
          emptyText="No URCs found. Click 'Add New URC' to create one."
        />
      </Card>



    </div>
  );
}
