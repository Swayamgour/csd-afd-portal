import React, { useState, useEffect } from 'react';
import {
  User, ShieldCheck, MapPin, FileCheck, CheckCircle2, Edit2, Save, AlertCircle, RefreshCw
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import Button from '../../components/common/Button.jsx';
import DocumentViewer from '../../components/common/DocumentViewer.jsx';
import FileUpload from '../../components/common/FileUpload.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetMyProfileQuery, useUpdateMyProfileMutation, useUploadBeneficiaryDocumentMutation, useUploadFileMutation } from '../../redux/api/beneficiaryApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function BeneficiaryProfile() {
  const { t, isHindi } = useTranslation();
  const { user: authUser } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState({ type: '', message: '' });

  const {
    data: profileData,
    isLoading: isProfileLoading,
    isError: isProfileError,
    error: profileError,
    refetch: refetchProfile,
  } = useGetMyProfileQuery();

  const [updateProfile, { isLoading: isUpdating }] = useUpdateMyProfileMutation();
  const [uploadFile, { isLoading: isUploadingFile }] = useUploadFileMutation();
  const [attachDoc, { isLoading: isAttachingDoc }] = useUploadBeneficiaryDocumentMutation();

  const beneficiary = profileData || {};
  const userAccount = beneficiary.userId || authUser || {};

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    serviceNumber: '',
    pan: '',
    rank: '',
    organization: '',
    unit: '',
    employmentStatus: 'SERVING',
    payLevel: '',
    entitlement: '',
    cardId: '',
    chipNumber: '',
    ppo: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });

  useEffect(() => {
    if (beneficiary) {
      setFormData({
        name: beneficiary.name || userAccount.name || '',
        mobile: userAccount.mobile || '',
        email: userAccount.email || '',
        serviceNumber: beneficiary.serviceNumber || '',
        pan: beneficiary.pan || '',
        rank: beneficiary.rank || '',
        organization: beneficiary.organization || '',
        unit: beneficiary.unit || '',
        employmentStatus: beneficiary.employmentStatus || 'SERVING',
        payLevel: beneficiary.payLevel || '',
        entitlement: beneficiary.entitlement || '',
        cardId: beneficiary.cardId || '',
        chipNumber: beneficiary.chipNumber || '',
        ppo: beneficiary.ppo || '',
        line1: beneficiary.address?.line1 || '',
        line2: beneficiary.address?.line2 || '',
        city: beneficiary.address?.city || '',
        state: beneficiary.address?.state || '',
        pincode: beneficiary.address?.pincode || '',
      });
    }
  }, [profileData]);

  const tabs = [
    { id: 'personal', label: isHindi ? 'व्यक्तिगत एवं सेवा अभिलेख' : 'Personal & Service Records', icon: User },
    { id: 'contact', label: isHindi ? 'संपर्क एवं आवासीय पता' : 'Contact & Residential Address', icon: MapPin },
    { id: 'documents', label: isHindi ? 'अपलोड किए गए दस्तावेज़' : 'Uploaded Documents', icon: FileCheck },
  ];

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast({ type: '', message: '' }), 4000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        serviceNumber: formData.serviceNumber,
        pan: formData.pan,
        rank: formData.rank,
        organization: formData.organization,
        unit: formData.unit,
        employmentStatus: formData.employmentStatus,
        payLevel: formData.payLevel,
        entitlement: formData.entitlement,
        cardId: formData.cardId,
        chipNumber: formData.chipNumber,
        ppo: formData.ppo,
        address: {
          line1: formData.line1,
          line2: formData.line2,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
        },
      };

      await updateProfile(payload).unwrap();
      setEditing(false);
      showToast('success', isHindi ? 'प्रोफ़ाइल और सेवा विवरण सफलतापूर्वक अपडेट किए गए।' : 'Profile and service credentials updated successfully.');
    } catch (err) {
      showToast('error', getErrorMessage(err, isHindi ? 'प्रोफ़ाइल अपडेट करने में विफल।' : 'Failed to update profile.'));
    }
  };

  const handleDocumentUpload = async (file) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('files', file);

      const res = await uploadFile(fd).unwrap();
      const uploadedItem = Array.isArray(res) ? res[0] : res?.data?.[0];
      const fileUrl = uploadedItem?.url;

      if (!fileUrl) {
        throw new Error('Upload succeeded but no file URL returned');
      }

      await attachDoc({
        type: file.name.slice(0, 30),
        fileUrl,
      }).unwrap();

      showToast('success', isHindi ? `दस्तावेज़ "${file.name}" सफलतापूर्वक अपलोड और संलग्न किया गया।` : `Document "${file.name}" uploaded and attached successfully.`);
      refetchProfile();
    } catch (err) {
      showToast('error', getErrorMessage(err, isHindi ? 'दस्तावेज़ अपलोड करने में विफल।' : 'Failed to upload document.'));
    }
  };

  if (isProfileLoading) {
    return (
      <Loader variant="page" label={isHindi ? 'सत्यापित लाभार्थी प्रोफ़ाइल लोड हो रही है' : 'Loading verified beneficiary profile'} />
    );
  }

  if (isProfileError) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-5 text-red-800 flex items-start gap-4">
          <AlertCircle className="w-6 h-6 flex-shrink-0 text-red-600" />
          <div className="flex-1">
            <h3 className="font-bold text-lg mb-1">{isHindi ? 'प्रोफ़ाइल लोड करने में विफल' : 'Failed to Load Profile'}</h3>
            <p className="text-sm mb-3">{getErrorMessage(profileError)}</p>
            <button
              onClick={() => refetchProfile()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover-bg-bad-strong text-white rounded font-medium text-sm transition"
            >
              <RefreshCw size={14} /> {t('common.retry')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVerified = beneficiary.verificationStatus === 'VERIFIED';
  const documents = beneficiary.documents || [];

  return (
    <div className="beneficiary-profile-page">
      <PageHeader
        title={t('beneficiary.profile.title')}
        subtitle={t('beneficiary.profile.subtitle')}
        actions={
          activeTab === 'personal' || activeTab === 'contact' ? (
            editing ? (
              <div className="row gap-1">
                <Button variant="outline" onClick={() => setEditing(false)} disabled={isUpdating}>
                  {t('common.cancel')}
                </Button>
                <Button variant="primary" icon={Save} onClick={handleSave} disabled={isUpdating}>
                  {isUpdating ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : t('beneficiary.profile.saveChanges')}
                </Button>
              </div>
            ) : (
              <></>
              // <Button variant="outline" icon={Edit2} onClick={() => setEditing(true)}>
              //   Edit Profile
              // </Button>
            )
          ) : null
        }
      />

      {toast.message && (
        <div
          className={`alert-banner ${toast.type === 'error' ? 'error bg-red-50 text-red-800 border-red-200' : 'success'} mb-2 small`}
          role="alert"
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Profile Overview Card */}
      <div className="panel profile-hero-card mb-3">
        <div className="between align-center flex-wrap gap-2">
          <div className="row align-center gap-2">
            <div className="profile-hero-avatar-wrap">
              <div className="beneficiary-avatar-lg">
                {(beneficiary.name || 'B').charAt(0).toUpperCase()}
              </div>
              <span className="profile-verified-badge" title={isVerified ? 'CSD Verified' : 'Verification Pending'}>
                <ShieldCheck size={14} />
              </span>
            </div>
            <div>
              <div className="row align-center gap-1 mb-1">
                <h2 className="h3 mb-0">{beneficiary.name || userAccount.name}</h2>
                <span className={`badge-pill ${isVerified ? 'badge-success' : 'badge-primary'} badge-sm`}>
                  {beneficiary.rank || 'Armed Forces'}
                </span>
              </div>
              <p className="small muted mb-1">
                {isHindi ? 'सेवा संख्या:' : 'Service No:'} <b>{beneficiary.serviceNumber || (isHindi ? 'निर्धारित नहीं' : 'Not Set')}</b> · {isHindi ? 'पैन:' : 'PAN:'} <b>{beneficiary.pan || (isHindi ? 'निर्धारित नहीं' : 'Not Set')}</b> · {isHindi ? 'कार्ड आईडी:' : 'Card ID:'} <b>{beneficiary.cardId || (isHindi ? 'निर्धारित नहीं' : 'Not Set')}</b>
              </p>
            </div>
          </div>

          <div className="profile-completion-box panel">
            <div className="between small mb-1">
              <span className="font-semibold">{isHindi ? 'खाता स्थिति' : 'Account Status'}</span>
              <span className="font-bold text-brand">{beneficiary.verificationStatus || 'PENDING'}</span>
            </div>
            <div className="progress-bar-track">
              <div
                className={`progress-bar-fill ${isVerified ? 'verified' : 'pending'}`}
              />
            </div>
            <span className="micro muted mt-1 block">
              {isVerified
                ? (isHindi ? 'सीएसडी द्वारा सभी अनिवार्य सेवा प्रमाण स्वीकृत' : 'All mandatory service proofs approved by CSD')
                : (isHindi ? 'व्यवस्थापक द्वारा सत्यापन के अधीन' : 'Under verification by administrator')}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-3" />

      {/* Tab 1: Personal & Service Information */}
      {activeTab === 'personal' && (
        <div className="grid-2-col gap-2">
          <Card title={isHindi ? 'व्यक्तिगत जानकारी' : 'Personal Information'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'पूरा नाम:' : 'Full Name:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{beneficiary.name}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'सेवा संख्या:' : 'Service Number:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.serviceNumber}
                    onChange={(e) => setFormData({ ...formData, serviceNumber: e.target.value })}
                  />
                ) : (
                  <span className="font-mono font-semibold">{beneficiary.serviceNumber || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'स्थायी खाता संख्या (PAN):' : 'Permanent Account Number (PAN):'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.pan}
                    onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                  />
                ) : (
                  <span className="font-mono font-semibold">{beneficiary.pan || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'स्मार्ट कार्ड आईडी:' : 'Smart Card ID:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.cardId}
                    onChange={(e) => setFormData({ ...formData, cardId: e.target.value })}
                  />
                ) : (
                  <span className="font-mono font-semibold">{beneficiary.cardId || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'पीपीओ संख्या (यदि सेवानिवृत्त):' : 'PPO Number (if retired):'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.ppo}
                    onChange={(e) => setFormData({ ...formData, ppo: e.target.value })}
                  />
                ) : (
                  <span className="font-mono font-semibold">{beneficiary.ppo || (isHindi ? 'लागू नहीं (सेवारत)' : 'N/A (Serving)')}</span>
                )}
              </div>
            </div>
          </Card>

          <Card title={isHindi ? 'सैन्य सेवा विवरण' : 'Military Service Information'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'सेवा शाखा / संगठन:' : 'Service Branch / Org:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{beneficiary.organization || 'Defence Forces'}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'कार्यरत यूनिट:' : 'Serving Unit:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{beneficiary.unit || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'रैंक / ग्रेड:' : 'Rank / Grade:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.rank}
                    onChange={(e) => setFormData({ ...formData, rank: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{beneficiary.rank || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'वेतन स्तर (7वां CPC):' : 'Pay Level (7th CPC):'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    placeholder="e.g. Level 7"
                    value={formData.payLevel}
                    onChange={(e) => setFormData({ ...formData, payLevel: e.target.value })}
                  />
                ) : (
                  <span className="font-bold text-brand">{beneficiary.payLevel || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{t('checkout.beneficiaryCard.employmentStatus')}:</span>
                {editing ? (
                  <select
                    className="form-control"
                    value={formData.employmentStatus}
                    onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                  >
                    <option value="SERVING">SERVING</option>
                    <option value="RETIRED">RETIRED</option>
                    <option value="DEFENCE_CIVILIAN">DEFENCE CIVILIAN</option>
                  </select>
                ) : (
                  <span className="font-semibold">{beneficiary.employmentStatus || 'SERVING'}</span>
                )}
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{t('checkout.beneficiaryCard.entitlementCategory')}:</span>
                {editing ? (
                  <input
                    className="form-control"
                    placeholder="e.g. AFD-I / AFD-II"
                    value={formData.entitlement}
                    onChange={(e) => setFormData({ ...formData, entitlement: e.target.value })}
                  />
                ) : (
                  <span>{beneficiary.entitlement || 'AFD-I & AFD-II Standard'}</span>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Contact Information & Address */}
      {activeTab === 'contact' && (
        <div className="grid-2-col gap-2">
          <Card title={isHindi ? 'संपर्क विवरण' : 'Contact Communication'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{t('checkout.beneficiaryCard.mobileNo')}:</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{userAccount.mobile || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'पंजीकृत ईमेल:' : 'Registered Email:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                ) : (
                  <span className="font-semibold">{userAccount.email}</span>
                )}
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'ईमेल सत्यापन:' : 'Email Verification:'}</span>
                <span className={userAccount.isEmailVerified ? 'text-green font-semibold' : 'text-amber-600 font-semibold'}>
                  {userAccount.isEmailVerified ? (isHindi ? '● सत्यापित ✓' : '● Verified ✓') : (isHindi ? '● सत्यापन लंबित' : '● Verification Pending')}
                </span>
              </div>
            </div>
          </Card>

          <Card title={isHindi ? 'आवासीय पता' : 'Residential Address'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'पता पंक्ति 1:' : 'Address Line 1:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.line1}
                    onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                  />
                ) : (
                  <span>{beneficiary.address?.line1 || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'पता पंक्ति 2:' : 'Address Line 2:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.line2}
                    onChange={(e) => setFormData({ ...formData, line2: e.target.value })}
                  />
                ) : (
                  <span>{beneficiary.address?.line2 || '-'}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'शहर:' : 'City:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                ) : (
                  <span className="font-medium">{beneficiary.address?.city || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'राज्य:' : 'State:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  />
                ) : (
                  <span className="font-medium">{beneficiary.address?.state || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'पिनकोड:' : 'Pincode:'}</span>
                {editing ? (
                  <input
                    className="form-control"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  />
                ) : (
                  <span className="font-medium">{beneficiary.address?.pincode || (isHindi ? 'निर्धारित नहीं' : 'Not set')}</span>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 4: Documents */}
      {activeTab === 'documents' && (
        <Card
          title={isHindi ? 'अभिलेख में सत्यापित दस्तावेज़' : 'Verified Documents on File'}
          subtitle={isHindi ? 'AFD खरीद के लिए अपलोड किए गए सभी दस्तावेज़ सीएसडी के सुरक्षित स्टोरेज में संग्रहीत हैं।' : 'All documents uploaded for AFD procurement are digitally archived in CSD secure storage.'}
        >
          {documents.length > 0 ? (
            <div className="doc-list-grid mb-3">
              {documents.map((doc, idx) => (
                <DocumentViewer
                  key={idx}
                  name={doc.type || `${isHindi ? 'दस्तावेज़' : 'Document'}-${idx + 1}`}
                  size={isHindi ? 'संग्रहीत' : 'Archived'}
                  status={doc.fileUrl ? (isHindi ? 'अभिलेख में सुरक्षित' : 'Stored on File') : (isHindi ? 'लंबित' : 'Pending')}
                />
              ))}
            </div>
          ) : (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-center mb-3">
              <p className="text-slate-600 text-sm">{isHindi ? 'अभी तक कोई सेवा दस्तावेज़ अपलोड नहीं किया गया है।' : 'No service documents uploaded yet.'}</p>
            </div>
          )}

          <div className="upload-new-box p-3 panel bg-bg">
            <h4 className="small font-semibold mb-2">{isHindi ? 'अतिरिक्त / नवीनीकृत दस्तावेज़ अपलोड करें' : 'Upload Additional / Renewal Document'}</h4>
            <FileUpload
              label={isHindi ? 'दस्तावेज़ फ़ाइल चुनें (वेतन पर्ची, सर्विस बुक, PPO, या उपलब्धता प्रमाणपत्र)' : 'Select Document File (Salary Slip, Service Book, PPO, or Availment Cert)'}
              helperText={isHindi ? '10MB तक PDF या स्कैन की गई छवि' : 'PDF or scanned image up to 10MB'}
              onFileSelect={handleDocumentUpload}
              disabled={isUploadingFile || isAttachingDoc}
            />
            {(isUploadingFile || isAttachingDoc) && (
              <p className="text-brand text-xs mt-2 flex items-center gap-1 font-medium">
                <Loader variant="inline" size="sm" label={isHindi ? 'प्रोफ़ाइल से अपलोड और संलग्न किया जा रहा है...' : 'Uploading and attaching to profile...'} />
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

export default BeneficiaryProfile;
