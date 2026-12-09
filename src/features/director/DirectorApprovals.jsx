import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '../../components/common/Card.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { Button } from '../../components/common/Button.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetUsersQuery, useApproveUserMutation, useRejectUserMutation } from '../../redux/api/adminApi.js';
import { UserX, Clock, Eye, Edit2, Search, X, ShieldCheck, CheckCircle, AlertTriangle, CreditCard, Check } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export function DirectorApprovals({ defaultTab = 'PENDING' }) {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const [statusTab, setStatusTab] = useState(defaultTab);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setStatusTab(defaultTab);
  }, [defaultTab]);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState('');

  // Inline rejection state
  const [rejectModalUser, setRejectModalUser] = useState(null);
  const [rejectReason, setRejectReason] = useState('Service records mismatch with Armed Forces database');
  const [rejectCustomRemarks, setRejectCustomRemarks] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // RTK Query: Single source of truth for users list & mutations
  const { data: rawUsers = [], isLoading: loading, refetch } = useGetUsersQuery({ limit: 300 });
  const [approveUserMutation] = useApproveUserMutation();
  const [rejectUserMutation] = useRejectUserMutation();

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const users = useMemo(() => {
    const list = Array.isArray(rawUsers) ? rawUsers : [];
    return list.filter((u) => {
      const r = String(u.role || '').toUpperCase();
      return r === 'BENEFICIARY' || r === 'CUSTOMER' || u.beneficiary || u.serviceNumber;
    });
  }, [rawUsers]);

  // 1-Click Approve Action
  const handleApprove = async (user) => {
    const targetId = user.id || user._id;
    setActionLoadingId(targetId);
    try {
      await approveUserMutation({ id: targetId, remarks: 'Verified and approved by CS Director' }).unwrap();
      showToast(
        isHindi
          ? `✓ लाभार्थी "${user.name || user.username}" सफलतापूर्वक स्वीकृत। पात्रता अनलॉक हो गई!`
          : `✓ Beneficiary "${user.name || user.username}" approved successfully. Entitlement unlocked!`
      );
      refetch();
    } catch (err) {
      console.error('[DirectorApprovals] approval error:', err);
      alert(err?.data?.message || err.message || (isHindi ? 'पंजीकरण स्वीकृत करने में विफल।' : 'Failed to approve registration.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  // Rejection Submit Action
  const handleConfirmReject = async (e) => {
    e?.preventDefault();
    if (!rejectModalUser) return;

    const targetId = rejectModalUser.id || rejectModalUser._id;
    const finalRemarks = rejectCustomRemarks.trim()
      ? `${rejectReason}: ${rejectCustomRemarks.trim()}`
      : rejectReason;

    setActionLoadingId(targetId);
    try {
      await rejectUserMutation({ id: targetId, remarks: finalRemarks }).unwrap();
      showToast(
        isHindi
          ? `"${rejectModalUser.name || rejectModalUser.username}" का आवेदन अस्वीकृत किया गया।`
          : `Application for "${rejectModalUser.name || rejectModalUser.username}" was REJECTED.`
      );
      setRejectModalUser(null);
      setRejectCustomRemarks('');
      refetch();
    } catch (err) {
      console.error('[DirectorApprovals] reject error:', err);
      alert(err?.data?.message || err.message || (isHindi ? 'पंजीकरण अस्वीकार करने में विफल।' : 'Failed to reject registration.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleUserUpdated = (updatedUser) => {
    showToast(
      isHindi
        ? `✓ "${updatedUser.name || updatedUser.username}" का विवरण अपडेट किया गया।`
        : `✓ Details updated for "${updatedUser.name || updatedUser.username}".`
    );
    refetch();
  };

  // Metrics computation
  const metrics = {
    total: users.length,
    pending: users.filter((u) => {
      const v = u.verificationStatus || u.beneficiary?.verificationStatus || '';
      return v === 'PENDING' || u.status === 'Pending' || u.adminApproval === 'PENDING';
    }).length,
    approved: users.filter((u) => {
      const v = u.verificationStatus || u.beneficiary?.verificationStatus || '';
      return v === 'VERIFIED' || v === 'APPROVED' || u.status === 'Active';
    }).length,
    rejected: users.filter((u) => {
      const v = u.verificationStatus || u.beneficiary?.verificationStatus || '';
      return v === 'REJECTED' || u.status === 'Denied' || u.status === 'INACTIVE';
    }).length,
  };

  // Filter list
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const vStatus = u.verificationStatus || u.beneficiary?.verificationStatus || (u.status === 'Pending' ? 'PENDING' : 'VERIFIED');
      const isPending = vStatus === 'PENDING' || u.adminApproval === 'PENDING';
      const isApproved = vStatus === 'VERIFIED' || vStatus === 'APPROVED';
      const isRejected = vStatus === 'REJECTED';

      if (statusTab === 'PENDING' && !isPending) return false;
      if (statusTab === 'APPROVED' && !isApproved) return false;
      if (statusTab === 'REJECTED' && !isRejected) return false;

      if (categoryFilter !== 'ALL') {
        const cat = u.category || u.beneficiary?.category || u.beneficiary?.employmentStatus || '';
        if (!cat.toUpperCase().includes(categoryFilter.toUpperCase())) return false;
      }

      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase().trim();
        const b = u.beneficiary || {};
        const match =
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.mobile || u.phone || '').includes(q) ||
          (b.serviceNumber || u.serviceNumber || '').toLowerCase().includes(q) ||
          (b.cardId || u.cardId || '').toLowerCase().includes(q) ||
          (b.rank || u.rank || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [users, statusTab, categoryFilter, debouncedSearch]);

  const columns = [
    {
      header: isHindi ? 'लाभार्थी जानकारी' : 'Beneficiary Information',
      accessor: 'name',
      render: (u) => {
        const b = u.beneficiary || {};
        return (
          <div className="flex-align-center-gap-sm">
            <div className="director-avatar-box">
              {(u.name || 'B').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="portal-profile-name font-semibold">
                {u.name || (isHindi ? 'अज्ञात लाभार्थी' : 'Unknown Beneficiary')}
              </div>
              <div className="portal-subtext-muted flex-align-center-gap-xs">
                <span className="portal-text-brand font-semibold">{b.rank || u.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces')}</span>
                <span>•</span>
                <span>{b.serviceNumber || u.serviceNumber || (isHindi ? 'सेवा सं. नहीं' : 'No Svc No')}</span>
              </div>
              <div className="portal-subtext-muted fs-xs">
                {b.organization || u.service || 'Indian Army'} ({b.category || 'SERVING'})
              </div>
            </div>
          </div>
        );
      }
    },
    {
      header: isHindi ? 'सीएसडी कार्ड व पहचान' : 'CSD Card & Identity',
      accessor: 'cardId',
      render: (u) => {
        const b = u.beneficiary || {};
        return (
          <div className="fs-sm">
            <div className="portal-flex-align-center-gap-xs font-semibold portal-text-slate">
              <CreditCard size={14} color="var(--color-primary)" />
              <span>{isHindi ? 'कार्ड:' : 'Card:'} {b.cardId || u.cardId || (isHindi ? 'आवंटित नहीं' : 'Not Assigned')}</span>
            </div>
            <div className="portal-subtext-muted fs-xs">
              {isHindi ? 'चिप:' : 'Chip:'} {b.chipNumber || u.chipNumber || 'N/A'}
            </div>
            <div className="portal-text-success font-semibold fs-xs">
              {isHindi ? 'पात्रता:' : 'Entitlement:'} {b.entitlement || u.eligibility?.category || (isHindi ? 'मानक' : 'Standard')}
            </div>
          </div>
        );
      }
    },
    {
      header: isHindi ? 'संपर्क व स्टेशन' : 'Contact & Station',
      accessor: 'contact',
      render: (u) => {
        const b = u.beneficiary || {};
        const addr = b.address || u.address || {};
        return (
          <div className="fs-sm portal-text-slate">
            <div>{u.email || (isHindi ? 'कोई ईमेल पंजीकृत नहीं' : 'No email registered')}</div>
            <div className="portal-profile-name font-semibold">{u.mobile || u.phone || (isHindi ? 'फ़ोन नहीं' : 'No phone')}</div>
            <div className="portal-subtext-muted fs-xs">
              {addr.city ? `${addr.city}, ${addr.state || ''}` : (b.unit || (isHindi ? 'स्टेशन N/A' : 'Station N/A'))}
            </div>
          </div>
        );
      }
    },
    {
      header: isHindi ? 'अनुमोदन स्थिति' : 'Approval State',
      accessor: 'status',
      render: (u) => {
        const vStatus = u.verificationStatus || u.beneficiary?.verificationStatus || '';
        const isPending = vStatus === 'PENDING' || u.status === 'Pending' || u.adminApproval === 'PENDING';
        const isApproved = vStatus === 'VERIFIED' || vStatus === 'APPROVED' || u.status === 'Active';

        return (
          <div>
            {isPending ? (
              <span className="badge-status-awaiting">
                <Clock size={12} /> {isHindi ? 'सीएस निदेशक प्रतीक्षित' : 'Awaiting CS Director'}
              </span>
            ) : isApproved ? (
              <span className="badge-status-approved">
                <CheckCircle size={12} /> {isHindi ? 'स्वीकृत / सत्यापित' : 'Approved / Verified'}
              </span>
            ) : (
              <span className="badge-status-rejected">
                <UserX size={12} /> {isHindi ? 'अस्वीकृत' : 'Rejected'}
              </span>
            )}
            {u.remarks && (
              <div className="portal-subtext-muted fs-xs mt-xs truncate-max-w-160" title={u.remarks}>
                {isHindi ? 'टिप्पणी:' : 'Note:'} {u.remarks}
              </div>
            )}
          </div>
        );
      }
    },
    {
      header: isHindi ? 'सीएस निदेशक कार्रवाई' : 'CS Director Actions',
      accessor: 'actions',
      render: (u) => {
        const targetId = u.id || u._id;
        const isLoading = actionLoadingId === targetId;
        const vStatus = u.verificationStatus || u.beneficiary?.verificationStatus || '';
        const isPending = vStatus === 'PENDING' || u.status === 'Pending' || u.adminApproval === 'PENDING';
        const isApproved = vStatus === 'VERIFIED' || vStatus === 'APPROVED' || u.status === 'Active';

        return (
          <div className="portal-flex-wrap-gap-xs flex-align-center-gap-xs">
            {/* 1. APPROVE BUTTON */}
            {isPending && (
              <Button
                size="sm"
                className="btn-approve-success-pill"
                disabled={isLoading}
                onClick={() => handleApprove(u)}
                title={isHindi ? 'लाभार्थी पंजीकरण स्वीकृत करें और AFD खरीद अधिकृत करें' : 'Approve Beneficiary Registration and Authorize AFD Purchase'}
              >
                {isLoading ? '...' : (<span className="ic-inline"><Check size={14} /> {isHindi ? 'स्वीकृत करें' : 'Approve'}</span>)}
              </Button>
            )}

            {/* 2. REJECT BUTTON */}
            {isPending && (
              <Button
                size="sm"
                variant="outline"
                className="btn-deny-danger-pill"
                disabled={isLoading}
                onClick={() => setRejectModalUser(u)}
                title={isHindi ? 'कारण सहित अस्वीकार करें' : 'Reject with reasons'}
              >
                {isHindi ? 'अस्वीकार करें' : 'Reject'}
              </Button>
            )}

            {/* Re-approve for rejected applications */}
            {!isPending && !isApproved && (
              <Button
                size="sm"
                className="btn-approve-success-pill"
                disabled={isLoading}
                onClick={() => handleApprove(u)}
                title={isHindi ? 'पुनः मूल्यांकन व स्वीकृत करें' : 'Re-evaluate & Approve'}
              >
                <span className="ic-inline"><Check size={14} /> {isHindi ? 'पुनः स्वीकृत करें' : 'Re-Approve'}</span>
              </Button>
            )}

            {/* 3. EDIT PROFILE BUTTON (Exclusively for CS Director) */}
            <button
              type="button"
              className="circle btn-icon-action-edit"
              title={isHindi ? 'लाभार्थी विवरण व सेवा रिकॉर्ड संपादित करें' : 'Edit Beneficiary Details & Service Records'}
              onClick={() => navigate(`/director/users/${u.id || u._id}/edit`)}
            >
              <Edit2 size={14} />
            </button>

            {/* 4. INSPECT BUTTON */}
            <button
              type="button"
              className="circle btn-icon-action-inspect"
              title={isHindi ? 'पूरा प्रोफ़ाइल विवरण देखें' : 'View Full Profile Details'}
              onClick={() => navigate(`/director/users/${u.id || u._id}`)}
            >
              <Eye size={14} />
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="director-approvals-page pb-3xl">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="director-toast">
          <CheckCircle size={18} />
          <span>{toastMessage}</span>
        </div>
      )}



      {/* CS Director Official Authority Banner */}
      <div className="director-authority-banner">
        <div>
          <div className="portal-flex-align-center-gap-sm mb-xs">
            <ShieldCheck size={20} color="var(--color-primary-light)" />
            <span className="director-authority-title">
              {isHindi ? 'कैंटीन स्टोर्स डिपार्टमेंट • निदेशालय डेस्क' : 'CANTEEN STORES DEPARTMENT • DIRECTORATE DESK'}
            </span>
          </div>
          <div className="director-authority-desc">
            {isHindi ? (
              <>संशोधित सीएसडी पोर्टल दिशानिर्देशों के तहत, मांग जनरेट करने से पहले <strong>सभी नए पंजीकृत उपयोगकर्ताओं का अनुमोदन केवल सीएस निदेशक द्वारा</strong> आवश्यक है। सिस्टम प्रशासकों के पास केवल अवलोकन अधिकार हैं।</>
            ) : (
              <>Under revised CSD portal guidelines, <strong>all newly registered users require authorization exclusively by the CS Director</strong> before demand generation is enabled. System administrators possess view-only oversight.</>
            )}
          </div>
        </div>
        <div className="director-authority-metrics">
          <div>
            <div className="director-authority-metric-label">{isHindi ? 'लंबित कार्रवाइयां' : 'Pending Actions'}</div>
            <div className="director-authority-metric-pending">{metrics.pending}</div>
          </div>
          <div className="director-metric-divider">
            <div className="director-authority-metric-label">{isHindi ? 'कुल सत्यापित' : 'Total Verified'}</div>
            <div className="director-authority-metric-approved">{metrics.approved}</div>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="csd-kpi-grid">
        <StatCard
          title={isHindi ? 'लंबित अनुमोदन' : 'Pending Approvals'}
          value={String(metrics.pending)}
          subtitle={metrics.pending > 0 ? (isHindi ? 'सीएस निदेशक कार्रवाई आवश्यक' : 'Requires CS Director Action') : (isHindi ? 'सब स्पष्ट' : 'All Clear')}
          isPositive={metrics.pending === 0}
          className={metrics.pending > 0 ? 'director-card-pending-alert' : ''}
        />
        <StatCard
          title={isHindi ? 'स्वीकृत लाभार्थी' : 'Approved Beneficiaries'}
          value={String(metrics.approved)}
          change={`+${metrics.approved}`}
          isPositive={true}
          subtitle={isHindi ? 'मांग जनरेट करने के पात्र' : 'Entitled for Demand Generation'}
        />
        <StatCard
          title={isHindi ? 'अस्वीकृत पंजीकरण' : 'Rejected Registrations'}
          value={String(metrics.rejected)}
          subtitle={isHindi ? 'चिह्नित / असंगत' : 'Flagged / Mismatched'}
        />
        <StatCard
          title={isHindi ? 'कुल पंजीकृत लाभार्थी' : 'Total Registered Beneficiaries'}
          value={String(metrics.total)}
          subtitle={isHindi ? 'भारतीय सशस्त्र बल हितधारक' : 'Indian Armed Forces Stakeholders'}
        />
      </div>

      {/* Main Table Card */}
      <Card
        title={isHindi ? 'लाभार्थी सत्यापन एवं रिकॉर्ड संपादन डेस्क' : 'Beneficiary Verification & Record Editing Desk'}
        actions={
          <div className="portal-subtext-muted fs-sm">
            {isHindi ? (
              <><strong>{users.length}</strong> में से <strong>{filteredUsers.length}</strong> रिकॉर्ड प्रदर्शित</>
            ) : (
              <>Showing <strong>{filteredUsers.length}</strong> of <strong>{users.length}</strong> records</>
            )}
          </div>
        }
      >
        {/* Tabs and Filters */}
        <div className="director-table-filter-bar">
          {/* Status Tabs */}
          <div className="portal-flex-wrap-gap-xs">
            {[
              { id: 'PENDING', label: isHindi ? 'लंबित अनुमोदन' : 'Pending Approvals', count: metrics.pending, alert: metrics.pending > 0 },
              { id: 'APPROVED', label: isHindi ? 'स्वीकृत व सक्रिय' : 'Approved & Active', count: metrics.approved },
              { id: 'REJECTED', label: isHindi ? 'अस्वीकृत' : 'Rejected', count: metrics.rejected },
              { id: 'ALL', label: isHindi ? 'सभी लाभार्थी' : 'All Beneficiaries', count: metrics.total }
            ].map((tab) => {
              const active = statusTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusTab(tab.id)}
                  className={`director-tab-btn ${active ? 'active' : ''}`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`director-tab-badge ${active ? 'active' : tab.alert ? 'is-alert' : ''}`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Category Filter */}
          <div className="director-filter-controls">
            <div className="pos-relative-min-w-240">
              <Search size={15} className="director-search-icon" aria-hidden="true" />
              <input
                type="text"
                placeholder={isHindi ? 'नाम, सेवा सं., कार्ड, ईमेल खोजें...' : 'Search name, svc no, card, email...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-control"
                aria-label={isHindi ? 'नाम, सेवा सं., कार्ड या ईमेल खोजें' : 'Search name, svc no, card, or email'}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="director-search-clear-btn"
                  aria-label={isHindi ? 'खोज साफ़ करें' : 'Clear search'}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="form-control director-filter-select"
              aria-label={isHindi ? 'श्रेणी फ़िल्टर' : 'Filter by category'}
            >
              <option value="ALL">{isHindi ? 'सभी श्रेणियां' : 'All Categories'}</option>
              <option value="SERVING">{isHindi ? 'सेवारत कार्मिक' : 'Serving Personnel'}</option>
              <option value="EX_SERVICEMAN">{isHindi ? 'भूतपूर्व सैनिक' : 'Ex-Servicemen'}</option>
              <option value="DEFENCE_CIVILIAN">{isHindi ? 'रक्षा नागरिक' : 'Defence Civilians'}</option>
              <option value="WIDOW">{isHindi ? 'विधवा / NOK' : 'Widow / NOK'}</option>
            </select>
          </div>
        </div>

        {/* Data Table */}
        <DataTable
          columns={columns}
          data={filteredUsers}
          loading={loading}
          emptyText={
            searchQuery || statusTab !== 'ALL' || categoryFilter !== 'ALL'
              ? (isHindi ? 'आपके वर्तमान फ़िल्टर से कोई लाभार्थी आवेदन मेल नहीं खाता।' : 'No beneficiary applications match your current filters.')
              : (isHindi ? 'कोई लाभार्थी रिकॉर्ड नहीं मिला।' : 'No beneficiary records found.')
          }
        />
      </Card>

      {/* Inline Reject Workflow Card */}
      {rejectModalUser && (
        <div className="card mb-2" style={{ borderColor: '#fca5a5', background: '#fff5f5' }}>
          <div className="card-header" style={{ background: '#fef2f2', borderBottomColor: '#fecaca' }}>
            <h3 className="card-title text-danger row align-center gap-1">
              <AlertTriangle size={18} />
              {isHindi
                ? `लाभार्थी आवेदन अस्वीकार करें: ${rejectModalUser.name || rejectModalUser.username}`
                : `Reject Beneficiary Application: ${rejectModalUser.name || rejectModalUser.username}`}
            </h3>
          </div>
          <form onSubmit={handleConfirmReject} className="card-body">
            <div className="form-group">
              <label className="form-label">
                {isHindi ? 'अस्वीकृति का मुख्य कारण *' : 'Primary Reason for Rejection *'}
              </label>
              <select
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="form-select"
              >
                <option value="Service records mismatch with Armed Forces database">{isHindi ? 'सशस्त्र बल डेटाबेस से सेवा रिकॉर्ड मेल नहीं खाता' : 'Service records mismatch with Armed Forces database'}</option>
                <option value="CSD smart canteen card invalid or expired">{isHindi ? 'सीएसडी स्मार्ट कैंटीन कार्ड अमान्य या समाप्त' : 'CSD smart canteen card invalid or expired'}</option>
                <option value="Incomplete or unverified identity documentation">{isHindi ? 'अपूर्ण या असत्यापित पहचान दस्तावेज़' : 'Incomplete or unverified identity documentation'}</option>
                <option value="Entitlement category does not match rank/pay level">{isHindi ? 'पात्रता श्रेणी रैंक/वेतन स्तर से मेल नहीं खाती' : 'Entitlement category does not match rank/pay level'}</option>
                <option value="Duplicate beneficiary account detected">{isHindi ? 'डुप्लिकेट लाभार्थी खाता पाया गया' : 'Duplicate beneficiary account detected'}</option>
                <option value="Other administrative grounds">{isHindi ? 'अन्य प्रशासनिक कारण' : 'Other administrative grounds'}</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                {isHindi ? 'लाभार्थी के लिए अतिरिक्त टिप्पणियां / सुधार निर्देश' : 'Additional Remarks / Correction Instructions for Beneficiary'}
              </label>
              <textarea
                rows={3}
                value={rejectCustomRemarks}
                onChange={(e) => setRejectCustomRemarks(e.target.value)}
                placeholder={isHindi ? 'आवश्यक दस्तावेज़ या सुधार स्पष्ट करें ताकि उपयोगकर्ता सुधार करके पुनः आवेदन कर सके...' : 'Explain the required documents or correction so the user can rectify and re-apply...'}
                className="form-textarea"
              />
            </div>

            <div className="form-actions">
              <Button variant="outline" type="button" onClick={() => setRejectModalUser(null)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                variant="danger"
                type="submit"
                loading={actionLoadingId === (rejectModalUser.id || rejectModalUser._id)}
              >
                {isHindi ? 'अस्वीकृति की पुष्टि करें' : 'Confirm Rejection'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
