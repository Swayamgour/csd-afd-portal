import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Warehouse, CheckCircle2, Plus, Edit2, Eye, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Button from '../../components/common/Button.jsx';
import { useGetUrcsQuery, useUpdateUrcMutation } from '../../redux/api/orgApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdUrcs() {
  const { isHindi } = useTranslation();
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
      showToast(
        isHindi
          ? `URC "${urc.name}" अब ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} है।`
          : `URC "${urc.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`
      );
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'स्थिति बदलने में विफल' : 'Failed to toggle status')));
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
      header: isHindi ? 'स्टेशन कैंटीन (URC)' : 'Station Canteen (URC)',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="csd-row-title">{row.name}</strong>
          <span className="csd-subtext-muted">
            <Warehouse size={12} color="#0d9488" />
            {isHindi ? 'मूल डिपो:' : 'Parent Depot:'} <strong>{row.depotId?.name || (isHindi ? 'संबद्ध डिपो' : 'Attached Depot')}</strong>
            {row.depotId?.code ? ` (${row.depotId.code})` : ''}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'URC कोड' : 'URC Code',
      accessor: 'code',
      render: (row) => (
        <span className="csd-code-badge">
          {row.code}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्थान / राज्य' : 'Location / State',
      accessor: 'city',
      render: (row) => (
        <div>
          <span className="csd-loc-primary">{row.city || row.depotId?.city || '—'}</span>
          <span className="csd-loc-secondary">{row.state || row.depotId?.state || ''}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'प्रभारी अधिकारी / संपर्क' : 'Officer-in-Charge / Contact',
      accessor: 'person',
      render: (row) => (
        <div>
          <span className="csd-contact-name">{row.person || row.userId?.name || '—'}</span>
          <span className="csd-contact-phone">{row.phone || row.userId?.mobile || row.email || row.userId?.email || ''}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'active',
      render: (row) => (
        <span className={row.active ? 'csd-badge-active' : 'csd-badge-inactive'}>
          {row.active ? (isHindi ? 'सक्रिय' : 'ACTIVE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}
        </span>
      ),
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`/csd/urcs/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'URC देखें' : 'Inspect URC'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/csd/urcs/${row._id || row.id}/edit`)}
            className="csd-btn-action-edit"
            title={isHindi ? 'विवरण संपादित करें' : 'Edit Details'}
          >
            <Edit2 size={13} /> {isHindi ? 'संपादित करें' : 'Edit'}
          </button>
          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className={row.active ? 'csd-btn-action-delete' : 'csd-btn-action-view'}
          >
            {row.active ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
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
        title={isHindi ? 'यूनिट रन कैंटीन (URC) प्रबंधन' : 'Unit Run Canteen (URC) Management'}
        subtitle={isHindi ? 'क्षेत्रीय सीएसडी सप्लाई डिपो से संबद्ध सैन्य स्टेशन डिलीवरी केंद्र' : 'Military station delivery checkpoints affiliated with Regional CSD Supply Depots'}
        breadcrumbs={[{ label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' }, { label: 'URCs' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'URC सिंक करें' : 'Sync URCs')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/urcs/new')}>
              <Plus size={14} className="mr-xs" /> {isHindi ? 'नया URC जोड़ें' : 'Add New URC'}
            </Button>
          </div>
        }
      />

      <Card
        title={isHindi ? 'परिचालन URC रोस्टर' : 'Operational URC Roster'}
        subtitle={isHindi ? 'लाभार्थी ऑर्डर प्राप्ति और समापन के लिए अधिकृत बेस और स्टेशन कैंटीन' : 'Base and station canteens authorized for beneficiary order receipt and completion'}
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder={isHindi ? 'URC नाम, कोड, डिपो खोजें...' : 'Search URC name, code, depot...'}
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
          emptyText={isHindi ? "कोई URC नहीं मिला। नया बनाने के लिए 'नया URC जोड़ें' पर क्लिक करें।" : "No URCs found. Click 'Add New URC' to create one."}
        />
      </Card>



    </div>
  );
}
