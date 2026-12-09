import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Plus, Edit2, Eye, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';

import Button from '../../components/common/Button.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetDealersQuery, useGetOemsQuery, useUpdateDealerMutation } from '../../redux/api/orgApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdDealers() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: dealers = [], isLoading: loading, isFetching: refreshing, refetch } = useGetDealersQuery();
  const { data: oems = [] } = useGetOemsQuery({ active: true });
  const [updateDealer] = useUpdateDealerMutation();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [toastMessage, setToastMessage] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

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

  const handleToggleStatus = async (dealer) => {
    try {
      const nextActive = !dealer.active;
      await updateDealer({
        id: dealer._id || dealer.id,
        active: nextActive,
      }).unwrap();
      showToast(
        isHindi
          ? `डीलरशिप "${dealer.name}" अब ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} है।`
          : `Dealership "${dealer.name}" is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`
      );
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'स्थिति बदलने में विफल' : 'Failed to toggle status')));
    }
  };

  const filteredDealers = React.useMemo(() => {
    if (!debouncedSearch.trim()) return dealers;
    const q = debouncedSearch.toLowerCase().trim();
    return dealers.filter((d) => {
      const oemName = d.oemId?.name || '';
      return (
        (d.name || '').toLowerCase().includes(q) ||
        (d.code || '').toLowerCase().includes(q) ||
        (d.city || '').toLowerCase().includes(q) ||
        (d.state || '').toLowerCase().includes(q) ||
        oemName.toLowerCase().includes(q)
      );
    });
  }, [dealers, debouncedSearch]);

  const pagedDealers = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredDealers.slice(start, start + pageSize);
  }, [filteredDealers, page, pageSize]);

  const columns = [
    {
      header: isHindi ? 'शोरूम / डीलरशिप' : 'Showroom / Dealership',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="csd-row-title">
            {row.name || '—'}
          </strong>
        </div>
      ),
    },

    {
      header: isHindi ? 'डीलर कोड' : 'Dealer Code',
      accessor: 'code',
      render: (row) => (
        <span className="csd-code-badge">
          {row.code || '—'}
        </span>
      ),
    },

    {
      header: 'OEM',
      accessor: 'oemId',
      render: (row) => (
        <div>
          <span className="csd-loc-primary">
            {row.oemId?.name || '—'}
          </span>

          {row.oemId?.code && (
            <span className="csd-loc-secondary">
              {row.oemId.code}
            </span>
          )}
        </div>
      ),
    },

    {
      header: isHindi ? 'क्षेत्राधिकार व शहर' : 'Jurisdiction & City',
      accessor: 'city',
      render: (row) => (
        <div>
          <span className="csd-loc-primary">
            {row.city || '—'}
          </span>

          <span className="csd-loc-secondary">
            {row.state || '—'}
          </span>
        </div>
      ),
    },

    {
      header: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person',
      accessor: 'person',
      render: (row) => (
        <div>
          <span className="csd-contact-name">
            {row.person || (isHindi ? 'नोडल अधिकारी' : 'Nodal Officer')}
          </span>

          <span className="csd-contact-phone">
            {row.phone || '—'}
          </span>
        </div>
      ),
    },

    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'active',
      render: (row) => (
        <span
          className={
 row.active
 ? 'csd-badge-active'
 : 'csd-badge-inactive'
 }
        >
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
            onClick={() => navigate('/csd/dealer-products')}
            className="csd-btn-action-view"
            title={isHindi ? 'उत्पाद अधिकृत करें (DealerProduct मैट्रिक्स)' : 'Authorize Products (DealerProduct Matrix)'}
            style={{
              color: '#047857',
              borderColor: '#a7f3d0',
              background: '#ecfdf5',
            }}
          >
            <ShieldCheck size={13} />
            {isHindi ? 'उत्पाद' : 'Products'}
          </button>

          <button
            type="button"
            onClick={() => navigate(`/csd/dealers/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'डीलरशिप देखें' : 'Inspect Dealership'}
          >
            <Eye size={13} />
            {isHindi ? 'देखें' : 'View'}
          </button>

          <button
            type="button"
            onClick={() => navigate(`/csd/dealers/${row._id || row.id}/edit`)}
            className="csd-btn-action-edit"
            title={isHindi ? 'विवरण संपादित करें' : 'Edit Details'}
          >
            <Edit2 size={13} />
            {isHindi ? 'संपादित करें' : 'Edit'}
          </button>

          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className={
 row.active
 ? 'csd-btn-action-delete'
 : 'csd-btn-action-view'
 }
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
        title={isHindi ? 'अधिकृत डीलरशिप नेटवर्क' : 'Authorized Dealership Network'}
        subtitle={isHindi ? 'अधिकृत OEM निर्माताओं से संबद्ध शून्य-हैंडलिंग शुल्क डिलीवरी शोरूम' : 'Zero-handling fee delivery showrooms affiliated with authorized OEM manufacturers'}
        breadcrumbs={[{ label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' }, { label: isHindi ? 'डीलर' : 'Dealers' }]}
        actions={
          <div className="csd-toolbar-actions">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={refreshing}>
              {refreshing ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
              {refreshing ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'डीलर सिंक करें' : 'Sync Dealers')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/csd/dealers/new')}>
              <Plus size={14} className="mr-xs" /> {isHindi ? 'नया डीलर जोड़ें' : 'Add New Dealer'}
            </Button>
          </div>
        }
      />

      <Card
        title={isHindi ? 'डीलर नेटवर्क रोस्टर' : 'Dealer Network Roster'}
        subtitle={isHindi ? 'सभी राष्ट्रीय मूल्य क्षेत्रों में सूचीबद्ध डिलीवरी बिंदु' : 'Empaneled delivery points across all national price zones'}
        actions={
          <div className="csd-search-wrap">
            <Search size={14} className="csd-search-icon-pos" />
            <input
              type="text"
              placeholder={isHindi ? 'डीलर नाम, शहर, OEM खोजें...' : 'Search dealer name, city, OEM...'}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="form-control"
            />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={pagedDealers}
          loading={loading}
          pagination={{
            page,
            pageSize,
            totalItems: filteredDealers.length,
            totalPages: Math.ceil(filteredDealers.length / pageSize) || 1,
            onPageChange: (newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            onPageSizeChange: (newLimit) => {
              setPageSize(newLimit);
              setPage(1);
            },
          }}
          emptyText={isHindi ? "अभी तक कोई डीलरशिप पंजीकृत नहीं है। पंजीकृत करने के लिए 'नया डीलर जोड़ें' पर क्लिक करें।" : "No dealerships registered yet. Click 'Add New Dealer' to register."}
        />
      </Card>



    </div>
  );
}
