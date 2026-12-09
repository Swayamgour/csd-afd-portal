import EntityLockerCard from '../../components/common/EntityLockerCard.jsx';
import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, X, Edit3, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import { ErrorState } from '../../components/common/States.jsx';
import { useGetOemProfileQuery, useUpdateOemProfileMutation } from '../../redux/api/oemApi.js';
import { useGetCategoriesQuery } from '../../redux/api/productApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function OemProfile() {
  const { isHindi } = useTranslation();
  const { data: profileData, isLoading, isFetching, error, refetch } = useGetOemProfileQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateOemProfileMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [formError, setFormError] = useState('');

  const [formState, setFormState] = useState({
    legalName: '',
    shortName: '',
    gstin: '',
    panNumber: '',
    alternatePhone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    contactPersonName: '',
    contactPersonEmail: '',
    contactPersonPhone: '',
  });

  const org = profileData?.organization || {};
  const user = profileData?.user || {};
  const categoryById = new Map((Array.isArray(categories) ? categories : []).map((c) => [String(c._id || c.id), c.name || c.code]));
  const categoryLabel = Array.isArray(org.categoryIds)
    ? org.categoryIds
        .map((c) => (typeof c === 'object' ? c?.name || c?.code : categoryById.get(String(c)) || ''))
        .filter(Boolean)
        .join(', ')
    : org.category || '';

  useEffect(() => {
    if (org) {
      setFormState({
        legalName: org.legalName || '',
        shortName: org.shortName || '',
        gstin: org.gstin || org.gstNumber || '',
        panNumber: org.panNumber || '',
        alternatePhone: org.alternatePhone || '',
        address: org.address || '',
        city: org.city || '',
        state: org.state || '',
        pincode: org.pincode || '',
        contactPersonName: org.contactPerson?.name || org.person || '',
        contactPersonEmail: org.contactPerson?.email || org.email || '',
        contactPersonPhone: org.contactPerson?.phone || org.phone || '',
      });
    }
  }, [org]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      legalName: formState.legalName.trim(),
      shortName: formState.shortName.trim(),
      gstin: formState.gstin.trim().toUpperCase(),
      panNumber: formState.panNumber.trim().toUpperCase(),
      alternatePhone: formState.alternatePhone.trim(),
      address: formState.address.trim(),
      city: formState.city.trim(),
      state: formState.state.trim(),
      pincode: formState.pincode.trim(),
      person: formState.contactPersonName.trim(),
      email: formState.contactPersonEmail.trim(),
      phone: formState.contactPersonPhone.trim(),
      contactPerson: {
        name: formState.contactPersonName.trim(),
        email: formState.contactPersonEmail.trim(),
        phone: formState.contactPersonPhone.trim(),
      },
    };

    try {
      await updateProfile(payload).unwrap();
      setToastMessage(isHindi ? 'कॉर्पोरेट संस्थागत प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।' : 'Corporate institutional profile updated successfully.');
      setModalOpen(false);
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err) {
      setFormError(err?.data?.message || err?.message || (isHindi ? 'प्रोफ़ाइल अपडेट करने में विफल।' : 'Failed to update profile.'));
    }
  };

  if (isLoading) {
    return (
      <div className="oem-profile-page">
        <PageHeader title={isHindi ? 'OEM कॉर्पोरेट प्रोफ़ाइल' : 'OEM Corporate Profile'} subtitle={isHindi ? 'संस्थागत रिकॉर्ड लोड हो रहे हैं...' : 'Loading institutional records...'} />
        <Loader label={isHindi ? 'रजिस्ट्री से आधिकारिक निर्माता प्रोफ़ाइल प्राप्त की जा रही है...' : 'Fetching official manufacturer profile from registry...'} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="oem-profile-page">
        <PageHeader title={isHindi ? 'OEM कॉर्पोरेट प्रोफ़ाइल' : 'OEM Corporate Profile'} subtitle={isHindi ? 'प्रोफ़ाइल अनुपलब्ध' : 'Profile unavailable'} />
        <ErrorState
          title={isHindi ? 'OEM प्रोफ़ाइल लोड करने में असमर्थ' : 'Unable to load OEM Profile'}
          message={error?.data?.message || (isHindi ? 'कॉर्पोरेट प्रोफ़ाइल प्राप्त करने में विफल।' : 'Failed to retrieve corporate profile.')}
          onRetry={refetch}
        />
      </div>
    );
  }

  return (
    <div className="oem-profile-page space-y-6">
      <PageHeader
        title={isHindi ? 'OEM कॉर्पोरेट प्रोफ़ाइल व सूचीबद्धता रिकॉर्ड' : 'OEM Corporate Profile & Empanelment Record'}
        subtitle={isHindi ? 'ऑटोमोबाइल निर्माता संस्थागत साख, वेंडर कोड और सीएसडी नोडल संपर्क' : 'Automobile manufacturer institutional credentials, vendor codes, and CSD nodal contacts'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'कॉर्पोरेट प्रोफ़ाइल' : 'Corporate Profile' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={refetch}
            >
              {isHindi ? 'सिंक करें' : 'Sync'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={Edit3}
              onClick={() => setModalOpen(true)}
            >
              {isHindi ? 'विवरण संपादित करें' : 'Edit Details'}
            </Button>
          </div>
        }
      />

      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover-text-ok cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="grid-2-col gap-3">
        {/* Organization Card */}
        <Card
          title={isHindi ? 'संस्थागत संगठन साख' : 'Institutional Organization Credentials'}
          subtitle={isHindi ? 'पंजीकृत ऑटोमोबाइल निर्माता कॉर्पोरेट विवरण' : 'Registered automobile manufacturer corporate details'}
        >
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'पंजीकृत इकाई:' : 'Registered Entity:'}</span>
              <span className="font-semibold text-slate-900">{org.name || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'OEM कोड / संक्षिप्त नाम:' : 'OEM Code / Short Name:'}</span>
              <span className="font-mono font-semibold">{org.code || '—'} {org.shortName ? `(${org.shortName})` : ''}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'विधिक नाम:' : 'Legal Name:'}</span>
              <span className="font-medium">{org.legalName || org.name || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'श्रेणियां:' : 'Categories:'}</span>
              <span>{categoryLabel || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'सीएसडी वेंडर / फ़र्म कोड:' : 'CSD Vendor / Firm Code:'}</span>
              <span className="font-mono font-semibold text-brand">{org.vendorCode || org.firmCode || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">GSTIN / PAN:</span>
              <span className="font-mono">{[org.gstin || org.gstNumber, org.panNumber].filter(Boolean).join(' · ') || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'सीएसडी सूचीबद्धता स्थिति:' : 'CSD Empanelment Status:'}</span>
              {org.approvalStatus ? (
                <Badge variant={org.approvalStatus === 'APPROVED' ? 'success' : 'warning'}>
                  {org.approvalStatus}
                </Badge>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'कॉर्पोरेट पता:' : 'Corporate Address:'}</span>
              <span>{org.address || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'शहर / राज्य:' : 'City / State:'}</span>
              <span>{[org.city, org.state].filter(Boolean).join(', ') || '—'} {org.pincode ? `(${org.pincode})` : ''}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'संस्थागत हेल्पलाइन:' : 'Institutional Helpline:'}</span>
              <span>{[org.phone, org.alternatePhone].filter(Boolean).join(' / ') || '—'}</span>
            </div>
          </div>
        </Card>

        {/* Nodal Officer & Contact Person Card */}
        <Card
          title={isHindi ? 'अधिकृत नोडल अधिकारी व संपर्क बिंदु' : 'Authorized Nodal Officer & Focal Point'}
          subtitle={isHindi ? 'सीएसडी AFD संस्थागत लेनदेन के लिए अधिकृत नामित प्रतिनिधि' : 'Designated representative authorized for CSD AFD institutional transactions'}
        >
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'प्रमाणीकृत उपयोगकर्ता:' : 'Authenticated User:'}</span>
              <span className="font-semibold text-slate-900">{user.name || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'उपयोगकर्ता भूमिका:' : 'User Role:'}</span>
              <Badge variant="primary">{user.role || 'OEM'}</Badge>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'आधिकारिक ईमेल:' : 'Official Email:'}</span>
              <span className="font-mono">{user.email || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'पंजीकृत मोबाइल:' : 'Registered Mobile:'}</span>
              <span className="font-mono">{user.mobile || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'संपर्क व्यक्ति:' : 'Contact Person:'}</span>
              <span className="font-medium">{org.contactPerson?.name || org.person || '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'संपर्क ईमेल:' : 'Contact Email:'}</span>
              <span>{org.contactPerson?.email || org.email || user.email || '—'}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'संपर्क फ़ोन:' : 'Contact Phone:'}</span>
              <span>{org.contactPerson?.phone || org.phone || user.mobile || '—'}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Edit Profile Section */}
      {modalOpen && (
        <Card
          className="mt-4 border-accent"
          title={isHindi ? 'कॉर्पोरेट संस्थागत प्रोफ़ाइल संपादित करें' : 'Edit Corporate Institutional Profile'}
          subtitle={isHindi ? 'निर्माता संचार पते और नामित संपर्क व्यक्ति अपडेट करें' : 'Update manufacturer communication addresses and designated contact person'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          }
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-snug bg-red-50 border border-red-200 rounded text-red-700 text-sm flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="form-field">
                <label className="form-label">{isHindi ? 'विधिक इकाई नाम' : 'Legal Entity Name'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.legalName}
                  onChange={(e) => setFormState({ ...formState, legalName: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">{isHindi ? 'संक्षिप्त नाम / ब्रांड' : 'Short Name / Brand'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.shortName}
                  onChange={(e) => setFormState({ ...formState, shortName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="form-field">
                <label className="form-label">GSTIN</label>
                <input
                  type="text"
                  maxLength={15}
                  className="form-control font-mono"
                  value={formState.gstin}
                  onChange={(e) => setFormState({ ...formState, gstin: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">{isHindi ? 'PAN संख्या' : 'PAN Number'}</label>
                <input
                  type="text"
                  maxLength={10}
                  className="form-control font-mono"
                  value={formState.panNumber}
                  onChange={(e) => setFormState({ ...formState, panNumber: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">{isHindi ? 'वैकल्पिक फ़ोन' : 'Alternate Phone'}</label>
                <input
                  type="text"
                  maxLength={15}
                  className="form-control font-mono"
                  value={formState.alternatePhone}
                  onChange={(e) => setFormState({ ...formState, alternatePhone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">{isHindi ? 'पंजीकृत कॉर्पोरेट पता' : 'Registered Corporate Address'}</label>
              <input
                type="text"
                className="form-control"
                value={formState.address}
                onChange={(e) => setFormState({ ...formState, address: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="form-field">
                <label className="form-label">{isHindi ? 'शहर' : 'City'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.city}
                  onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">{isHindi ? 'राज्य' : 'State'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.state}
                  onChange={(e) => setFormState({ ...formState, state: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">{isHindi ? 'पिनकोड' : 'Pincode'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  value={formState.pincode}
                  onChange={(e) => setFormState({ ...formState, pincode: e.target.value })}
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg space-y-3 border">
              <h4 className="text-xs font-semibold text-slate-700 uppercase">{isHindi ? 'नामित संपर्क व्यक्ति' : 'Designated Contact Person'}</h4>
              <div className="grid grid-cols-3 gap-2">
                <div className="form-field">
                  <label className="form-label">{isHindi ? 'नाम' : 'Name'}</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.contactPersonName}
                    onChange={(e) => setFormState({ ...formState, contactPersonName: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">{isHindi ? 'ईमेल' : 'Email'}</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formState.contactPersonEmail}
                    onChange={(e) => setFormState({ ...formState, contactPersonEmail: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">{isHindi ? 'फ़ोन' : 'Phone'}</label>
                  <input
                    type="text"
                    className="form-control font-mono"
                    value={formState.contactPersonPhone}
                    onChange={(e) => setFormState({ ...formState, contactPersonPhone: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={isUpdating}
              >
                {isHindi ? 'प्रोफ़ाइल सहेजें' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </Card>
      )}
      <EntityLockerCard />
    </div>
  );
}
