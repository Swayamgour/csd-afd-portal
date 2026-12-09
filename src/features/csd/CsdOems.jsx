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
import { useTranslation } from '../../i18n/index.js';

export default function CsdOems() {
  const { isHindi } = useTranslation();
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
      showToast(
        isHindi
          ? `OEM "${oem.name}" अब ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} है।`
          : `OEM "${oem.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`
      );
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'स्थिति बदलने में विफल' : 'Failed to toggle status')));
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
      header: isHindi ? 'OEM नाम' : 'OEM Name',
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
      header: isHindi ? 'कोड' : 'Code',
      accessor: 'code',
      render: (row) => (
        <div>
          <span className="csd-code-badge">{row.code}</span>
          {row.firmCode && <span className="csd-loc-secondary">Firm: {row.firmCode}</span>}
        </div>
      ),
    },
    {
      header: isHindi ? 'श्रेणियां' : 'Categories',
      accessor: 'categoryIds',
      render: (row) => getCategories(row),
    },
    {
      header: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person',
      accessor: 'person',
      render: (row) => row.person || row.contactPerson?.name || '—',
    },
    {
      header: isHindi ? 'आधिकारिक ईमेल' : 'Official Email',
      accessor: 'email',
      render: (row) => row.email || row.contactPerson?.email || '—',
    },
    {
      header: isHindi ? 'मोबाइल' : 'Mobile',
      accessor: 'phone',
      render: (row) => row.phone || row.contactPerson?.phone || row.alternatePhone || '—',
    },
    {
      header: isHindi ? 'स्थान' : 'Location',
      accessor: 'city',
      render: (row) => [row.city, row.state].filter(Boolean).join(', ') || row.address || '—',
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'active',
      render: (row) => {
        const isActive = row.active ?? row.status === 'ACTIVE';
        return (
          <div>
            <span className={isActive ? 'csd-badge-active' : 'csd-badge-inactive'}>
              {isActive ? (isHindi ? 'सक्रिय' : 'ACTIVE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}
            </span>
            {row.approvalStatus && row.approvalStatus !== 'APPROVED' && (
              <span className="csd-loc-secondary">{row.approvalStatus}</span>
            )}
          </div>
        );
      },
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (row) => {
        const isActive = row.active ?? row.status === 'ACTIVE';
        return (
          <div className="csd-action-row">
            <button
              type="button"
              onClick={() => navigate(`/csd/oems/${row._id || row.id}`)}
              className="csd-btn-action-view"
              title={isHindi ? 'OEM प्रोफ़ाइल देखें' : 'Inspect OEM Profile'}
            >
              <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/csd/oems/${row._id || row.id}/edit`)}
              className="csd-btn-action-edit"
              title={isHindi ? 'विवरण संपादित करें' : 'Edit Details'}
            >
              <Edit2 size={13} /> {isHindi ? 'संपादित करें' : 'Edit'}
            </button>
            <button
              type="button"
              onClick={() => handleToggleStatus(row)}
              className={isActive ? 'csd-btn-action-delete' : 'csd-btn-action-view'}
            >
              {isActive ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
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
        title={isHindi ? 'सूचीबद्ध मूल उपकरण निर्माता (OEM)' : 'Empaneled Original Equipment Manufacturers (OEMs)'}
        subtitle={isHindi ? 'सीएसडी मुख्यालय के साथ वैध दर अनुबंध वाले ऑटोमोबाइल और व्हाइट-गुड्स निर्माता' : 'Automobile and white-goods manufacturers with valid Rate Contracts with CSD Head Office'}
        breadcrumbs={[{ label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' }, { label: 'OEMs' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'OEM सिंक करें' : 'Sync OEMs')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/oems/new')}>
              <Plus size={14} className="mr-xs" /> {isHindi ? 'नया OEM जोड़ें' : 'Add New OEM'}
            </Button>
          </div>
        }
      />

      <Card
        title={isHindi ? 'सक्रिय OEM रजिस्ट्री' : 'Active OEM Registry'}
        subtitle={isHindi ? 'सीएसडी डिपो के माध्यम से AFD-I और AFD-II इन्वेंटरी आपूर्ति करने के लिए अधिकृत निर्माता' : 'Manufacturers authorized to supply AFD-I and AFD-II inventory through CSD Depots'}
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder={isHindi ? 'OEM नाम, कोड, शहर खोजें...' : 'Search OEM name, code, city...'}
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
          emptyText={isHindi ? "डेटाबेस में कोई OEM नहीं मिला। नया जोड़ने के लिए 'नया OEM जोड़ें' पर क्लिक करें।" : "No OEMs found in database. Click 'Add New OEM' to register one."}
        />
      </Card>

    </div>
  );
}
