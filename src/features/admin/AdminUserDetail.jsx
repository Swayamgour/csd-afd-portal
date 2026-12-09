import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { User, ShieldCheck, Star, History, Clock, CheckCircle, XCircle, AlertTriangle, ArrowLeft, Edit2, Lock, Unlock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';

import { Button } from '../../components/common/Button.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { Tabs } from '../../components/common/Tabs.jsx';
import { ErrorState } from '../../components/common/States.jsx';
import { MASTER_ROLES, ROLE_LABELS } from '../../permissions/roles.js';
import { useGetUserByIdQuery, useGetUsersQuery, useUpdateUserStatusMutation, useApproveUserMutation, useRejectUserMutation } from '../../redux/api/adminApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function AdminUserDetail() {
  const { isHindi, locale } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isDirector = location.pathname.startsWith('/director');

  const [activeTab, setActiveTab] = useState('profile');
  const [toastMessage, setToastMessage] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('Service records mismatch with Armed Forces database');
  const [rejectCustomRemarks, setRejectCustomRemarks] = useState('');

  // Primary fetch by ID
  const { data: rawUser, isLoading, error, refetch } = useGetUserByIdQuery(id);
  // Fallback search across list if single endpoint formats differently
  const { data: rawList = [] } = useGetUsersQuery({}, { skip: Boolean(rawUser) });

  const [updateUserStatus, { isLoading: isStatusLoading }] = useUpdateUserStatusMutation();
  const [approveUser, { isLoading: isApproveLoading }] = useApproveUserMutation();
  const [rejectUser, { isLoading: isRejectLoading }] = useRejectUserMutation();

  const user = React.useMemo(() => {
    if (rawUser?.data) return rawUser.data;
    if (rawUser?._id || rawUser?.id) return rawUser;
    const list = Array.isArray(rawList) ? rawList : (rawList?.items || []);
    return list.find((u) => String(u._id || u.id) === String(id)) || null;
  }, [rawUser, rawList, id]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4500);
  };

  const handleToggleStatus = async () => {
    if (!user) return;
    const currentStatus = user.status || 'Active';
    const nextStatus = currentStatus === 'Active' || currentStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      await updateUserStatus({ id: user.id || user._id, status: nextStatus }).unwrap();
      showToast(
        isHindi
          ? `✓ खाता स्थिति ${nextStatus === 'ACTIVE' ? 'सक्रिय' : 'निलंबित'} में बदली गई।`
          : `✓ Account status changed to ${nextStatus === 'ACTIVE' ? 'Active' : 'Suspended'}.`
      );
      refetch();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'स्थिति अपडेट करने में विफल' : 'Failed to update status'));
    }
  };

  const handleApprove = async () => {
    if (!user) return;
    try {
      await approveUser({ id: user.id || user._id, remarks: 'Verified and approved by CS Director / Administrator' }).unwrap();
      showToast(isHindi ? `✓ लाभार्थी खाता "${user.name || user.username}" सफलतापूर्वक अनुमोदित!` : `✓ Beneficiary account "${user.name || user.username}" approved successfully!`);
      refetch();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता को अनुमोदित करने में विफल' : 'Failed to approve user'));
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!user) return;
    const finalRemarks = rejectCustomRemarks.trim()
      ? `${rejectReason}: ${rejectCustomRemarks.trim()}`
      : rejectReason;
    try {
      await rejectUser({ id: user.id || user._id, remarks: finalRemarks }).unwrap();
      showToast(isHindi ? `"${user.name || user.username}" का आवेदन अस्वीकृत किया गया।` : `Application for "${user.name || user.username}" was REJECTED.`);
      setShowRejectForm(false);
      refetch();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता को अस्वीकृत करने में विफल' : 'Failed to reject user'));
    }
  };

  if (isLoading) {
    return <Loader label={isHindi ? 'आधिकारिक उपयोगकर्ता फ़ाइल लोड हो रही है...' : 'Loading official user file...'} />;
  }

  if (!user && !isLoading) {
    return (
      <div className="page-container">
        <ErrorState
          title={isHindi ? 'उपयोगकर्ता खाता नहीं मिला' : 'User Account Not Found'}
          message={isHindi ? `आईडी ${id} के साथ उपयोगकर्ता फ़ाइल नहीं मिल सकी` : `Unable to find user file with ID: ${id}`}
          action={
            <Button
              variant="outline"
              icon={ArrowLeft}
              onClick={() => navigate(isDirector ? '/director/approvals' : '/admin/users')}
            >
              {isHindi ? 'उपयोगकर्ता सूची पर वापस जाएं' : 'Back to Users List'}
            </Button>
          }
        />
      </div>
    );
  }

  const roleObj = MASTER_ROLES.find((r) => r.code === user.role);
  const primaryRoleLabel = roleObj ? roleObj.label : ROLE_LABELS[user.role] || user.role;
  const beneficiary = user.beneficiary || {};
  const isPending =
    user.status === 'Pending' ||
    user.verificationStatus === 'PENDING' ||
    user.adminApproval === 'PENDING';
  const isSuspended = user.status === 'Suspended' || user.status === 'LOCKED' || user.status === 'Denied';

  const tabs = [
    { id: 'profile', label: isHindi ? 'पहचान एवं प्रोफ़ाइल' : 'Identity & Profile', icon: User },
    { id: 'roles', label: isHindi ? 'भूमिकाएं एवं RBAC' : 'Roles & RBAC', icon: ShieldCheck },
    { id: 'demands', label: isHindi ? 'मांगें एवं प्रतिक्रिया' : 'Demands & Feedback', icon: Star },
    { id: 'history', label: isHindi ? `स्थिति इतिहास (${user.statusHistory?.length || 0})` : `Status History (${user.statusHistory?.length || 0})`, icon: History },
    { id: 'audit', label: isHindi ? 'ऑडिट ट्रेल' : 'Audit Trail', icon: Clock },
  ];

  const backUrl = isDirector ? '/director/approvals' : '/admin/users';
  const editUrl = isDirector ? `/director/users/${id}/edit` : `/admin/users/${id}/edit`;

  return (
    <div className="page-container">
      <PageHeader
        title={user.name || user.username}
        subtitle={`${isHindi ? 'सिस्टम आईडी:' : 'System ID:'} ${user.id || user._id} · ${isHindi ? 'प्राथमिक भूमिका:' : 'Primary Role:'} ${primaryRoleLabel}`}
        breadcrumbs={[
          { label: isDirector ? (isHindi ? 'निदेशक अनुमोदन' : 'Director Approvals') : (isHindi ? 'सिस्टम एडमिन' : 'System Admin'), href: backUrl },
          { label: isHindi ? 'उपयोगकर्ता निर्देशिका' : 'User Directory', href: backUrl },
          { label: user.name || user.username },
        ]}
        actions={
          <div className="flex-gap-sm flex-wrap">
            <Button
              variant="outline"
              icon={ArrowLeft}
              onClick={() => navigate(backUrl)}
            >
              {isHindi ? 'वापस' : 'Back'}
            </Button>
            <Button
              icon={Edit2}
              onClick={() => navigate(editUrl)}
            >
              {isHindi ? 'प्रोफ़ाइल संपादित करें' : 'Edit Profile'}
            </Button>
            <Button
              variant={isSuspended ? 'success' : 'danger'}
              icon={isSuspended ? Unlock : Lock}
              loading={isStatusLoading}
              onClick={handleToggleStatus}
            >
              {isSuspended ? (isHindi ? 'खाता अनलॉक करें' : 'Unlock Account') : (isHindi ? 'खाता लॉक करें' : 'Lock Account')}
            </Button>
            {isPending && (
              <>
                <Button
                  variant="success"
                  icon={CheckCircle}
                  loading={isApproveLoading}
                  onClick={handleApprove}
                >
                  {isHindi ? 'पंजीकरण अनुमोदित करें' : 'Approve Registration'}
                </Button>
                <Button
                  variant="danger"
                  icon={XCircle}
                  onClick={() => setShowRejectForm(!showRejectForm)}
                >
                  {showRejectForm ? (isHindi ? 'अस्वीकृति रद्द करें' : 'Cancel Rejection') : (isHindi ? 'आवेदन अस्वीकृत करें' : 'Reject Application')}
                </Button>
              </>
            )}
          </div>
        }
      />

      {toastMessage && (
        <div className="alert alert-success row align-center gap-1 mb-2">
          <CheckCircle size={18} className="text-success" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Inline Rejection Panel */}
      {showRejectForm && (
        <div className="card mb-2" style={{ borderColor: '#fca5a5', background: '#fff5f5' }}>
          <div className="card-header" style={{ background: '#fef2f2', borderBottomColor: '#fecaca' }}>
            <h3 className="card-title text-danger row align-center gap-1">
              <AlertTriangle size={18} />
              {isHindi ? 'लाभार्थी आवेदन अस्वीकृत करें' : 'Reject Beneficiary Application'}
            </h3>
          </div>
          <form onSubmit={handleConfirmReject} className="card-body">
            <p className="muted small mb-1">
              {isHindi
                ? 'मानक अस्वीकृति कारण चुनें या कस्टम टिप्पणी दर्ज करें। आवेदक को अस्वीकृति सूचना भेजी जाएगी।'
                : 'Select standard rejection rationale or provide custom remarks. Rejection notification will be dispatched to the applicant.'}
            </p>
            <div className="form-group">
              <label className="form-label">{isHindi ? 'प्राथमिक अस्वीकृति कारण' : 'Primary Rejection Reason'}</label>
              <select
                className="form-select"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              >
                <option value="Service records mismatch with Armed Forces database">{isHindi ? 'सशस्त्र बल डेटाबेस से सेवा रिकॉर्ड मेल नहीं खाता' : 'Service records mismatch with Armed Forces database'}</option>
                <option value="Canteen Smart Card grocery ID invalid or expired">{isHindi ? 'कैंटीन स्मार्ट कार्ड किराना आईडी अमान्य या समाप्त' : 'Canteen Smart Card grocery ID invalid or expired'}</option>
                <option value="PAN / PPO credentials non-verifiable">{isHindi ? 'PAN / PPO क्रेडेंशियल असत्यापनीय' : 'PAN / PPO credentials non-verifiable'}</option>
                <option value="Discharge book / service book document unreadable">{isHindi ? 'डिस्चार्ज बुक / सेवा पुस्तिका दस्तावेज़ अपठनीय' : 'Discharge book / service book document unreadable'}</option>
                <option value="Eligibility quota exceeded according to pay level">{isHindi ? 'वेतन स्तर के अनुसार पात्रता कोटा समाप्त' : 'Eligibility quota exceeded according to pay level'}</option>
                <option value="Other administrative discrepancy">{isHindi ? 'अन्य प्रशासनिक विसंगति' : 'Other administrative discrepancy'}</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">{isHindi ? 'विशिष्ट प्रशासनिक टिप्पणियाँ' : 'Specific Administrative Remarks'}</label>
              <textarea
                className="form-textarea"
                rows="3"
                placeholder={isHindi ? 'आवेदक को अस्वीकृति का कारण समझाने वाला विवरण दर्ज करें...' : 'Enter details visible to the applicant explaining why application was rejected...'}
                value={rejectCustomRemarks}
                onChange={(e) => setRejectCustomRemarks(e.target.value)}
              />
            </div>
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowRejectForm(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button type="submit" variant="danger" loading={isRejectLoading}>
                {isHindi ? 'अस्वीकृति की पुष्टि करें' : 'Confirm Rejection'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Status Bar Card */}
      <div className="card mb-2">
        <div className="card-body p-2 row between align-center flex-wrap gap-1">
          <div className="row align-center gap-1">
            <div className="user-avatar-circle-sm" style={{ width: 44, height: 44, fontSize: '1.2rem' }}>
              {(user.name || user.username || 'U')[0].toUpperCase()}
            </div>
            <div>
              <div className="font-bold text-md color-ink">{user.name || user.username}</div>
              <div className="muted fs-xs">
                <code>{user.username}</code> · {user.email || (isHindi ? 'ईमेल पंजीकृत नहीं' : 'No email registered')} · {user.mobile || user.phone || (isHindi ? 'फ़ोन पंजीकृत नहीं' : 'No phone registered')}
              </div>
            </div>
          </div>
          <div className="row align-center gap-1 flex-wrap">
            <span className="muted fs-xs">{isHindi ? 'खाता स्थिति:' : 'Account Status:'}</span>
            <StatusBadge status={user.status || 'Active'} />
            <span className="muted fs-xs ml-xs">{isHindi ? 'सत्यापन:' : 'Verification:'}</span>
            <span className={`badge ${user.verificationStatus === 'APPROVED' || user.verificationStatus === 'VERIFIED' ? 'badge-success' : user.verificationStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>
              {user.verificationStatus || 'PENDING'}
            </span>
          </div>
        </div>
      </div>

      {/* Detail Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <div className="mt-1">
        {/* TAB 1: IDENTITY & PROFILE */}
        {activeTab === 'profile' && (
          <div className="grid-2-col gap-1">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">{isHindi ? 'पहचान एवं खाता क्रेडेंशियल' : 'Identity & Account Credentials'}</h3>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'पूरा नाम' : 'Full Name'}</label>
                    <div className="fw-semibold">{user.name || user.firstName || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'उपयोगकर्ता नाम' : 'Username'}</label>
                    <div className="font-mono">{user.username}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'प्राथमिक ईमेल' : 'Primary Email'}</label>
                    <div>{user.email || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'मोबाइल संख्या' : 'Mobile Number'}</label>
                    <div>{user.mobile || user.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'ईमेल सत्यापित (OTP)' : 'Email Verified (OTP)'}</label>
                    <div>
                      {user.isEmailVerified ? (
                        <span className="badge badge-success">{isHindi ? '✓ सत्यापित' : '✓ Verified'}</span>
                      ) : (
                        <span className="badge badge-warning">{isHindi ? 'असत्यापित' : 'Unverified'}</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'डिफ़ॉल्ट पासवर्ड बदला गया' : 'Default Password Changed'}</label>
                    <div>
                      {user.defaultPasswordChanged ? (
                        <span className="badge badge-success">{isHindi ? 'हाँ' : 'Yes'}</span>
                      ) : (
                        <span className="badge badge-danger">{isHindi ? 'रीसेट लंबित' : 'Pending Reset'}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Military & Beneficiary Service Records */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">{isHindi ? 'सशस्त्र बल एवं कैंटीन पात्रता' : 'Armed Forces & Canteen Entitlement'}</h3>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'सेवा संख्या' : 'Service Number'}</label>
                    <div className="font-mono font-bold">{beneficiary.serviceNumber || user.serviceNumber || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'रैंक / पदनाम' : 'Rank / Designation'}</label>
                    <div className="fw-semibold">{beneficiary.rank || user.rank || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'शाखा / सेवा' : 'Branch / Service'}</label>
                    <div>{beneficiary.organization || user.service || 'Indian Army'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'इकाई / रेजिमेंट' : 'Unit / Regiment'}</label>
                    <div>{beneficiary.unit || user.regiment || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'श्रेणी / सेवा स्थिति' : 'Category / Employment'}</label>
                    <div>
                      <span className="badge badge-info">
                        {beneficiary.category || beneficiary.employmentStatus || user.employmentStatus || 'SERVING'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'वेतन स्तर / ग्रेड' : 'Pay Level / Grade'}</label>
                    <div className="font-mono">{beneficiary.payLevel || user.payLevel || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'कैंटीन किराना कार्ड आईडी' : 'Canteen Grocery Card ID'}</label>
                    <div className="font-mono">{beneficiary.cardId || user.cardId || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'कार्ड चिप संख्या' : 'Card Chip Number'}</label>
                    <div className="font-mono">{beneficiary.chipNumber || user.chipNumber || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'पैन संख्या' : 'PAN Number'}</label>
                    <div className="font-mono">{beneficiary.pan || user.pan || 'N/A'}</div>
                  </div>
                  <div>
                    <label className="form-label text-muted">{isHindi ? 'PPO संख्या (यदि सेवानिवृत्त)' : 'PPO Number (if retired)'}</label>
                    <div className="font-mono">{beneficiary.ppo || user.ppo || 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ROLES & RBAC */}
        {activeTab === 'roles' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{isHindi ? 'भूमिका-आधारित एक्सेस नियंत्रण (RBAC) शासन' : 'Role-Based Access Control (RBAC) Governance'}</h3>
            </div>
            <div className="card-body">
              <div className="mb-2">
                <label className="form-label text-muted">{isHindi ? 'प्राथमिक सक्रिय भूमिका' : 'Primary Active Role'}</label>
                <div>
                  <span className="badge badge-role-boxed" style={{ fontSize: '0.9rem', padding: '0.4rem 0.8rem' }}>
                    {primaryRoleLabel}
                  </span>
                </div>
              </div>
              <div className="mb-2">
                <label className="form-label text-muted">{isHindi ? 'अतिरिक्त / द्वितीयक भूमिकाएं' : 'Additional / Secondary Roles'}</label>
                {user.otherRoles && user.otherRoles.length > 0 ? (
                  <div className="row gap-1 flex-wrap mt-xs">
                    {user.otherRoles.map((r) => (
                      <span key={r} className="badge badge-other-roles-tag">
                        {ROLE_LABELS[r] || r}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted small">{isHindi ? 'इस खाते से कोई द्वितीयक भूमिका मैप नहीं है।' : 'No secondary roles mapped to this account.'}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DEMANDS & FEEDBACK */}
        {activeTab === 'demands' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{isHindi ? 'लाभार्थी मांग कोटा एवं प्रतिक्रिया' : 'Beneficiary Demand Quota & Feedback'}</h3>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div>
                  <label className="form-label text-muted">{isHindi ? 'अंतिम चार-पहिया (कार) मांग दिनांक' : 'Last Four-Wheeler (Car) Demand Date'}</label>
                  <div className="font-mono">{user.lastDemand4Wheeler || (isHindi ? 'पिछली 4-पहिया मांग दर्ज नहीं' : 'No previous 4-wheeler demand recorded')}</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'अंतिम दो-पहिया मांग दिनांक' : 'Last Two-Wheeler Demand Date'}</label>
                  <div className="font-mono">{user.lastDemand2Wheeler || (isHindi ? 'पिछली 2-पहिया मांग दर्ज नहीं' : 'No previous 2-wheeler demand recorded')}</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'वेबसाइट अनुभव रेटिंग' : 'Website Experience Rating'}</label>
                  <div>{'★'.repeat(user.websiteRating || 5)}{'☆'.repeat(5 - (user.websiteRating || 5))} ({user.websiteRating || 5}/5)</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'उपयोगकर्ता प्रतिक्रिया / टिप्पणियाँ' : 'User Feedback / Comments'}</label>
                  <div>{user.feedbackComment || (isHindi ? 'कोई प्रतिक्रिया सबमिट नहीं की गई।' : 'No feedback submitted.')}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STATUS HISTORY */}
        {activeTab === 'history' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{isHindi ? 'सुरक्षा एवं खाता स्थिति संक्रमण ऑडिट' : 'Security & Account State Transition Audit'}</h3>
            </div>
            <div className="card-body">
              {user.statusHistory && user.statusHistory.length > 0 ? (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{isHindi ? 'स्थिति' : 'Status'}</th>
                        <th>{isHindi ? 'संक्रमण दिनांक' : 'Transition Date'}</th>
                        <th>{isHindi ? 'द्वारा परिवर्तित' : 'Changed By'}</th>
                        <th>{isHindi ? 'टिप्पणी / ऑडिट कारण' : 'Remarks / Audit Reason'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {user.statusHistory.map((h, i) => (
                        <tr key={i}>
                          <td><StatusBadge status={h.status} /></td>
                          <td className="font-mono fs-xs">{h.date ? new Date(h.date).toLocaleString(locale) : 'N/A'}</td>
                          <td>{h.changedBy || (isHindi ? 'सिस्टम प्रशासक' : 'System Administrator')}</td>
                          <td className="muted">{h.remarks || (isHindi ? 'मानक खाता रखरखाव' : 'Standard account maintenance')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <p className="empty-state-desc">{isHindi ? 'इस खाते के लिए कोई स्थिति संक्रमण इतिहास दर्ज नहीं है।' : 'No recorded status transition history for this account.'}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: AUDIT TRAIL */}
        {activeTab === 'audit' && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">{isHindi ? 'सिस्टम ऑडिट लॉग एवं टेलीमेट्री' : 'System Audit Log & Telemetry'}</h3>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div>
                  <label className="form-label text-muted">{isHindi ? 'खाता पंजीकरण दिनांक' : 'Account Registered On'}</label>
                  <div className="font-mono">{user.createdAt ? new Date(user.createdAt).toLocaleString(locale) : 'N/A'}</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'अंतिम प्रोफ़ाइल अपडेट' : 'Last Profile Update'}</label>
                  <div className="font-mono">{user.updatedAt ? new Date(user.updatedAt).toLocaleString(locale) : 'N/A'}</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'कुल प्रोफ़ाइल संपादन' : 'Total Profile Edits'}</label>
                  <div className="font-bold">{isHindi ? `${user.userEditedCount || 0} बार` : `${user.userEditedCount || 0} times`}</div>
                </div>
                <div>
                  <label className="form-label text-muted">{isHindi ? 'कुल स्थिति परिवर्तन' : 'Total Status Transitions'}</label>
                  <div className="font-bold">{isHindi ? `${user.statusChangeCount || 0} बार` : `${user.statusChangeCount || 0} times`}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminUserDetail;
