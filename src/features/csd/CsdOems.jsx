import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Plus, Edit2, Eye, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Button from '../../components/common/Button.jsx';
import { useGetOemsQuery, useUpdateOemMutation } from '../../redux/api/orgApi.js';
import { useGetCategoriesQuery } from '../../redux/api/productApi.js';
import Loader from '../../components/common/Loader.jsx';

export default function CsdOems() {
  const navigate = useNavigate();
  const location = useLocation();

  const { data: oems = [], isLoading: loading, isFetching: refreshing, refetch } = useGetOemsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const [updateOem] = useUpdateOemMutation();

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

  const handleToggleStatus = async (oem) => {
    try {
      const nextActive = !(oem.active ?? oem.status === 'ACTIVE');
      await updateOem({
        id: oem._id || oem.id,
        active: nextActive,
        status: nextActive ? 'ACTIVE' : 'INACTIVE',
      }).unwrap();
      showToast(`OEM "${oem.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`);
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || 'Failed to toggle status'));
    }
  };

  const categoryNameById = new Map((Array.isArray(categories) ? categories : []).map((c) => [String(c._id || c.id), c.name || c.code]));
  const getCategories = (o) => {
    const names = Array.isArray(o.categoryIds)
      ? o.categoryIds
          .map((c) => (typeof c === 'object' ? c?.name || c?.code : categoryNameById.get(String(c)) || ''))
          .filter(Boolean)
      : [];
    return names.length ? names.join(', ') : o.category || '—';
  };

  const filteredOems = oems.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const personName = o.person || o.contactPerson?.name || '';
    const emailVal = o.email || o.contactPerson?.email || '';
    return (
      (o.name || '').toLowerCase().includes(q) ||
      (o.legalName || '').toLowerCase().includes(q) ||
      (o.shortName || '').toLowerCase().includes(q) ||
      (o.code || '').toLowerCase().includes(q) ||
      (o.vendorCode || '').toLowerCase().includes(q) ||
      (o.firmCode || '').toLowerCase().includes(q) ||
      (o.gstin || '').toLowerCase().includes(q) ||
      personName.toLowerCase().includes(q) ||
      emailVal.toLowerCase().includes(q) ||
      (o.city || '').toLowerCase().includes(q) ||
      (o.state || '').toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: 'OEM Name',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="csd-row-title">{row.name}</strong>
          <span className="csd-loc-secondary">
            {row.gstin ? `GSTIN: ${row.gstin}` : row.vendorCode ? `Vendor: ${row.vendorCode}` : row.legalName && row.legalName !== row.name ? row.legalName : 'GSTIN: —'}
          </span>
        </div>
      ),
    },
    {
      header: 'Code',
      accessor: 'code',
      render: (row) => (
        <div>
          <span className="csd-code-badge">{row.code}</span>
          {row.firmCode && <span className="csd-loc-secondary">Firm: {row.firmCode}</span>}
        </div>
      ),
    },
    {
      header: 'Categories',
      accessor: 'categoryIds',
      render: (row) => getCategories(row),
    },
    {
      header: 'Contact Person',
      accessor: 'person',
      render: (row) => row.person || row.contactPerson?.name || '—',
    },
    {
      header: 'Official Email',
      accessor: 'email',
      render: (row) => row.email || row.contactPerson?.email || '—',
    },
    {
      header: 'Mobile',
      accessor: 'phone',
      render: (row) => row.phone || row.contactPerson?.phone || row.alternatePhone || '—',
    },
    {
      header: 'Location',
      accessor: 'city',
      render: (row) => [row.city, row.state].filter(Boolean).join(', ') || row.address || '—',
    },
    {
      header: 'Status',
      accessor: 'active',
      render: (row) => {
        const isActive = row.active ?? row.status === 'ACTIVE';
        return (
          <div>
            <span className={isActive ? 'csd-badge-active' : 'csd-badge-inactive'}>
              {isActive ? 'ACTIVE' : 'INACTIVE'}
            </span>
            {row.approvalStatus && row.approvalStatus !== 'APPROVED' && (
              <span className="csd-loc-secondary">{row.approvalStatus}</span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (row) => {
        const isActive = row.active ?? row.status === 'ACTIVE';
        return (
          <div className="csd-action-row">
            <button
              type="button"
              onClick={() => navigate(`/csd/oems/${row._id || row.id}`)}
              className="csd-btn-action-view"
              title="Inspect OEM Profile"
            >
              <Eye size={13} /> View
            </button>
            <button
              type="button"
              onClick={() => navigate(`/csd/oems/${row._id || row.id}/edit`)}
              className="csd-btn-action-edit"
              title="Edit Details"
            >
              <Edit2 size={13} /> Edit
            </button>
            <button
              type="button"
              onClick={() => handleToggleStatus(row)}
              className={isActive ? 'csd-btn-action-delete' : 'csd-btn-action-view'}
            >
              {isActive ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        );
      },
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
        title="Empaneled Original Equipment Manufacturers (OEMs)"
        subtitle="Automobile and white-goods manufacturers with valid Rate Contracts with CSD Head Office"
        breadcrumbs={[{ label: 'Catalog Master', href: '/csd/products' }, { label: 'OEMs' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? 'Syncing...' : 'Sync OEMs'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/oems/new')}>
              <Plus size={14} className="mr-xs" /> Add New OEM
            </Button>
          </div>
        }
      />

      <Card
        title="Active OEM Registry"
        subtitle="Manufacturers authorized to supply AFD-I and AFD-II inventory through CSD Depots"
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder="Search OEM name, code, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filteredOems}
          loading={loading}
          emptyText="No OEMs found in database. Click 'Add New OEM' to register one."
        />
      </Card>

    </div>
  );
}
