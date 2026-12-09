import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Plus, Edit2, Eye, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Button from '../../components/common/Button.jsx';
import { useGetDepotsQuery, useGetPriceZonesQuery, useUpdateDepotMutation } from '../../redux/api/orgApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdDepots() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: depots = [], isLoading: loading, isFetching: refreshing, refetch } = useGetDepotsQuery();
  const { data: priceZones = [] } = useGetPriceZonesQuery();
  const [updateDepot] = useUpdateDepotMutation();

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

  const handleToggleStatus = async (depot) => {
    try {
      const nextActive = !depot.active;
      await updateDepot({
        id: depot._id || depot.id,
        active: nextActive,
      }).unwrap();
      showToast(
        isHindi
          ? `डिपो "${depot.name}" अब ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} है।`
          : `Depot "${depot.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`
      );
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'स्थिति बदलने में विफल' : 'Failed to toggle status')));
    }
  };

  const filteredDepots = depots.filter((d) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const pzName = d.priceZoneId?.name || d.priceZoneId?.code || '';
    const statesText = Array.isArray(d.states) ? d.states.join(' ') : '';
    return (
      (d.name || '').toLowerCase().includes(q) ||
      (d.code || '').toLowerCase().includes(q) ||
      (d.city || '').toLowerCase().includes(q) ||
      (d.state || '').toLowerCase().includes(q) ||
      statesText.toLowerCase().includes(q) ||
      pzName.toLowerCase().includes(q) ||
      (d.person || '').toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: isHindi ? 'डिपो नाम' : 'Depot Name',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="csd-row-title">{row.name}</strong>
          <span className="csd-loc-secondary">{row.address || row.city || '—'}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'डिपो कोड' : 'Depot Code',
      accessor: 'code',
      render: (row) => (
        <span className="csd-code-badge">
          {row.code}
        </span>
      ),
    },
    {
      header: isHindi ? 'मूल्य क्षेत्र' : 'Price Zone',
      accessor: 'priceZoneId',
      render: (row) => {
        const zone = row.priceZoneId && typeof row.priceZoneId === 'object' ? row.priceZoneId : priceZones.find((z) => (z._id || z.id) === row.priceZoneId);
        return (
          <div>
            <span className="zone-chip">{zone?.name || zone?.code || '—'}</span>
            {zone?.code && zone?.name !== zone?.code && <span className="csd-loc-secondary font-mono">{zone.code}</span>}
          </div>
        );
      },
    },
    {
      header: isHindi ? 'स्थान / राज्य' : 'Location / State',
      accessor: 'city',
      render: (row) => {
        const stateText = row.state || (Array.isArray(row.states) ? row.states.join(', ') : '');
        return (
          <div>
            <span className="csd-loc-primary">{row.city || '—'}</span>
            <span className="csd-loc-secondary">{stateText}</span>
          </div>
        );
      },
    },
    {
      header: isHindi ? 'URC संख्या' : 'URCs',
      accessor: 'urcIds',
      render: (row) => {
        const count = Array.isArray(row.urcIds) ? row.urcIds.length : 0;
        return <span className="font-mono text-xs">{count} URC{isHindi ? '' : count === 1 ? '' : 's'}</span>;
      },
    },
    {
      header: isHindi ? 'कमांडिंग अधिकारी / नोडल' : 'Commanding Officer / Nodal',
      accessor: 'person',
      render: (row) => {
        const contactName = row.person || row.userId?.name || '—';
        const contactInfo = row.phone || row.email || row.userId?.mobile || row.userId?.email || '';
        return (
          <div>
            <span className="csd-contact-name">{contactName}</span>
            {contactInfo && <span className="csd-contact-phone">{contactInfo}</span>}
          </div>
        );
      },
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
            onClick={() => navigate(`/csd/depots/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'डिपो देखें' : 'Inspect Depot'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
          <button
            type="button"
            onClick={() => navigate(`/csd/depots/${row._id || row.id}/edit`)}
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
        title={isHindi ? 'क्षेत्रीय सीएसडी डिपो निदेशालय' : 'Regional CSD Depots Directorate'}
        subtitle={isHindi ? 'क्षेत्रीय AFD स्वीकृति कतारों और सप्लाई ऑर्डर का प्रबंधन करने वाले एरिया डिपो की परिचालन निगरानी' : 'Operational oversight of Area Depots managing regional AFD sanction queues and supply orders'}
        breadcrumbs={[{ label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' }, { label: isHindi ? 'डिपो' : 'Depots' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'डिपो सिंक करें' : 'Sync Depots')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/depots/new')}>
              <Plus size={14} className="mr-xs" /> {isHindi ? 'नया डिपो जोड़ें' : 'Add New Depot'}
            </Button>
          </div>
        }
      />

      <Card
        title={isHindi ? 'क्षेत्रीय डिपो रोस्टर' : 'Regional Depot Roster'}
        subtitle={isHindi ? 'मांग स्वीकृति, भुगतान सत्यापन और सप्लाई ऑर्डर जारी करने वाले क्षेत्राधिकार केंद्र' : 'Jurisdictional hubs executing demand sanctioning, payment verification, and Supply Order issuance'}
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder={isHindi ? 'डिपो नाम, कोड, राज्य खोजें...' : 'Search depot name, code, state...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control"
            />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filteredDepots}
          loading={loading}
          emptyText={isHindi ? "कोई डिपो नहीं मिला। नया बनाने के लिए 'नया डिपो जोड़ें' पर क्लिक करें।" : "No depots found. Click 'Add New Depot' to create one."}
        />
      </Card>



    </div>
  );
}
