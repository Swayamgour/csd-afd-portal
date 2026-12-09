import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';

import { Button } from '../../components/common/Button.jsx';


import { MASTER_ROLES } from '../../permissions/roles.js';
import { useGetUserByIdQuery, useGetUsersQuery, useUpdateUserMutation } from '../../redux/api/adminApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export function AdminUserEdit() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isDirector = location.pathname.startsWith('/director');

  const { data: rawUser, isLoading } = useGetUserByIdQuery(id);
  const { data: rawList = [] } = useGetUsersQuery({}, { skip: Boolean(rawUser) });
  const [updateUser, { isLoading: isSaving }] = useUpdateUserMutation();

  const user = React.useMemo(() => {
    if (rawUser?.data) return rawUser.data;
    if (rawUser?._id || rawUser?.id) return rawUser;
    const list = Array.isArray(rawList) ? rawList : (rawList?.items || []);
    return list.find((u) => String(u._id || u.id) === String(id)) || null;
  }, [rawUser, rawList, id]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    role: 'BENEFICIARY',
    serviceNumber: '',
    rank: '',
    organization: 'Indian Army',
    unit: '',
    employmentStatus: 'SERVING',
    category: 'SERVING',
    entitlement: '',
    payLevel: '',
    pan: '',
    ppo: '',
    cardId: '',
    chipNumber: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [errors, setErrors] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (user) {
      const b = user.beneficiary || {};
      const addr = b.address || user.address || {};
      setFormData({
        name: user.name || b.name || '',
        email: user.email || '',
        mobile: user.mobile || user.phone || '',
        role: user.role || 'BENEFICIARY',
        serviceNumber: b.serviceNumber || user.serviceNumber || '',
        rank: b.rank || user.rank || '',
        organization: b.organization || user.service || 'Indian Army',
        unit: b.unit || user.regiment || '',
        employmentStatus: b.employmentStatus || (user.status === 'Retired' ? 'RETIRED' : 'SERVING'),
        category: b.category || 'SERVING',
        entitlement: b.entitlement || (user.eligibility?.category) || 'JCO / Equivalent',
        payLevel: b.payLevel || user.payLevel || '',
        pan: b.pan || user.panNumber || user.pan || '',
        ppo: b.ppo || user.ppo || '',
        cardId: b.cardId || user.cardId || '',
        chipNumber: b.chipNumber || user.chipNumber || '',
        addressLine1: addr.line1 || addr.addressLine1 || '',
        city: addr.city || '',
        state: addr.state || '',
        pincode: addr.pincode || '',
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = isHindi ? 'पूरा नाम आवश्यक है' : 'Full name is required';
    if (!formData.email.trim()) {
      newErrors.email = isHindi ? 'ईमेल पता आवश्यक है' : 'Email address is required';
    } else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,10})+$/.test(formData.email.trim())) {
      newErrors.email = isHindi ? 'एक मान्य ईमेल पता दर्ज करें' : 'Enter a valid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const updatePayload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        role: formData.role,
        beneficiary: {
          name: formData.name.trim(),
          serviceNumber: formData.serviceNumber.trim(),
          rank: formData.rank.trim(),
          organization: formData.organization,
          unit: formData.unit.trim(),
          employmentStatus: formData.employmentStatus,
          category: formData.category,
          entitlement: formData.entitlement,
          payLevel: formData.payLevel.trim(),
          pan: formData.pan.trim(),
          ppo: formData.ppo.trim(),
          cardId: formData.cardId.trim(),
          chipNumber: formData.chipNumber.trim(),
          address: {
            line1: formData.addressLine1.trim(),
            city: formData.city.trim(),
            state: formData.state.trim(),
            pincode: formData.pincode.trim(),
          }
        }
      };

      await updateUser({ id: user.id || user._id, ...updatePayload }).unwrap();
      const backUrl = isDirector ? `/director/users/${id}` : `/admin/users/${id}`;
      navigate(backUrl);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता प्रोफ़ाइल अपडेट करने में विफल' : 'Failed to update user profile'));
    }
  };

  const backUrl = isDirector ? `/director/users/${id}` : `/admin/users/${id}`;

  if (isLoading) {
    return <Loader label={isHindi ? 'उपयोगकर्ता प्रोफ़ाइल लोड हो रही है...' : 'Loading user profile...'} />;
  }

  return (
    <div className="page-container">
      <PageHeader
        title={`${isHindi ? 'उपयोगकर्ता संपादित करें:' : 'Edit User:'} ${formData.name || user?.username || (isHindi ? 'उपयोगकर्ता खाता' : 'User Account')}`}
        subtitle={isHindi ? 'पहचान रिकॉर्ड, सेवा क्रेडेंशियल, कैंटीन कार्ड मैपिंग और भूमिका अनुमतियाँ अपडेट करें' : 'Update identity records, service credentials, canteen card mapping, and role permissions'}
        breadcrumbs={[
          { label: isDirector ? (isHindi ? 'निदेशक अनुमोदन' : 'Director Approvals') : (isHindi ? 'सिस्टम एडमिन' : 'System Admin'), href: isDirector ? '/director/approvals' : '/admin/users' },
          { label: user?.name || user?.username || (isHindi ? 'उपयोगकर्ता विवरण' : 'User Details'), href: backUrl },
          { label: isHindi ? 'संपादित करें' : 'Edit' },
        ]}
        actions={
          <div className="flex-gap-sm">
            <Button
              variant="outline"
              icon={ArrowLeft}
              onClick={() => navigate(backUrl)}
            >
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button
              icon={Save}
              loading={isSaving}
              onClick={handleSubmit}
            >
              {isHindi ? 'प्रोफ़ाइल बदलाव सहेजें' : 'Save Profile Changes'}
            </Button>
          </div>
        }
      />

      <form onSubmit={handleSubmit}>
        <div className="card mb-2">
          <div className="card-header">
            <h3 className="card-title">{isHindi ? '1. बुनियादी पहचान एवं संपर्क जानकारी' : '1. Basic Identity & Contact Information'}</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">{isHindi ? 'पूरा नाम *' : 'Full Name *'}</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'सिस्टम उपयोगकर्ता नाम (केवल पठनीय)' : 'System Username (Read-Only)'}</label>
                <input
                  type="text"
                  disabled
                  className="form-control font-mono"
                  value={user?.username || ''}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'ईमेल पता *' : 'Email Address *'}</label>
                <input
                  type="email"
                  required
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'मोबाइल संख्या' : 'Mobile Number'}</label>
                <input
                  type="tel"
                  className="form-control font-mono"
                  placeholder="+91 98765 00000"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'प्राथमिक पोर्टल भूमिका' : 'Primary Portal Role'}</label>
                <select
                  className="form-select"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  {MASTER_ROLES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Military Service & Canteen Card Record */}
        <div className="card mb-2">
          <div className="card-header">
            <h3 className="card-title">{isHindi ? '2. सशस्त्र बल एवं सीएसडी स्मार्ट कार्ड रिकॉर्ड' : '2. Armed Forces & CSD Smart Card Records'}</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">{isHindi ? 'सेवा संख्या' : 'Service Number'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder="e.g. JC-123456X"
                  value={formData.serviceNumber}
                  onChange={(e) => setFormData({ ...formData, serviceNumber: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'रैंक / पदनाम' : 'Rank / Designation'}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Subedar Major / Colonel"
                  value={formData.rank}
                  onChange={(e) => setFormData({ ...formData, rank: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'संगठन / शाखा' : 'Organization / Branch'}</label>
                <select
                  className="form-select"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                >
                  <option value="Indian Army">Indian Army</option>
                  <option value="Indian Navy">Indian Navy</option>
                  <option value="Indian Air Force">Indian Air Force</option>
                  <option value="Indian Coast Guard">Indian Coast Guard</option>
                  <option value="Assam Rifles">Assam Rifles</option>
                  <option value="GREF / BRO">GREF / BRO</option>
                  <option value="Defence Civilians">Defence Civilians</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'इकाई / रेजिमेंट' : 'Unit / Regiment'}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 5 Sikh Light Infantry"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'सेवा स्थिति' : 'Employment Status'}</label>
                <select
                  className="form-select"
                  value={formData.employmentStatus}
                  onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                >
                  <option value="SERVING">{isHindi ? 'सेवारत (SERVING)' : 'SERVING'}</option>
                  <option value="RETIRED">{isHindi ? 'सेवानिवृत्त (ESM)' : 'RETIRED (ESM)'}</option>
                  <option value="FAMILY_PENSIONER">{isHindi ? 'पारिवारिक पेंशनभोगी / विधवा' : 'FAMILY PENSIONER / WIDOW'}</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'वेतन स्तर / मैट्रिक्स ग्रेड' : 'Pay Level / Matrix Grade'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder="e.g. Level 7"
                  value={formData.payLevel}
                  onChange={(e) => setFormData({ ...formData, payLevel: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'कैंटीन किराना कार्ड आईडी' : 'Canteen Grocery Card ID'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder={isHindi ? '16-अंकीय स्मार्ट कार्ड आईडी' : '16-digit Smart Card ID'}
                  value={formData.cardId}
                  onChange={(e) => setFormData({ ...formData, cardId: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'कार्ड चिप संख्या' : 'Card Chip Number'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder={isHindi ? 'चिप क्रमांक संख्या' : 'Chip serial number'}
                  value={formData.chipNumber}
                  onChange={(e) => setFormData({ ...formData, chipNumber: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'पैन संख्या' : 'PAN Number'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder="ABCDE1234F"
                  value={formData.pan}
                  onChange={(e) => setFormData({ ...formData, pan: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'PPO संख्या (यदि सेवानिवृत्त)' : 'PPO Number (if retired)'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder={isHindi ? 'पेंशन भुगतान आदेश सं.' : 'Pension Payment Order No.'}
                  value={formData.ppo}
                  onChange={(e) => setFormData({ ...formData, ppo: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Address Card */}
        <div className="card mb-2">
          <div className="card-header">
            <h3 className="card-title">{isHindi ? '3. आवासीय एवं संचार पता' : '3. Residential & Communication Address'}</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">{isHindi ? 'पता पंक्ति' : 'Address Line'}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={isHindi ? 'मकान सं., गली, सेक्टर/ग्राम' : 'House No., Street, Sector/Village'}
                  value={formData.addressLine1}
                  onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'शहर / जिला' : 'City / District'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'राज्य' : 'State'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'पिन कोड' : 'PIN Code'}</label>
                <input
                  type="text"
                  className="form-control font-mono"
                  placeholder={isHindi ? '6-अंकीय पिन' : '6-digit PIN'}
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="card-footer">
            <div className="form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(backUrl)}
              >
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                loading={isSaving}
              >
                {isHindi ? 'बदलाव सहेजें' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default AdminUserEdit;
