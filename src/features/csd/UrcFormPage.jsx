import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Save, AlertCircle, Mail, MapPin, Lock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';

import {
  useGetUrcsQuery,
  useGetUrcByIdQuery,
  useCreateOrgAccountMutation,
  useUpdateUrcMutation,
} from '../../redux/api/orgApi.js';
import OrgLinkFields, {
  normState,
  emptyOrgLink,
  emptyLogin,
  validateOrgLink,
  validateLogin,
  orgLinkPayload,
  orgErrorMessage,
  LoginFields,
} from '../org/OrgLinkFields.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

const ROLE = 'URC';

export default function UrcFormPage() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: rawUrc, isLoading: isLoadingUrc } = useGetUrcByIdQuery(id, { skip: !isEdit });
  const { data: urcsList } = useGetUrcsQuery({}, { skip: !isEdit || Boolean(rawUrc) });

  const [createOrgAccount, { isLoading: isCreating }] = useCreateOrgAccountMutation();
  const [updateUrc, { isLoading: isUpdating }] = useUpdateUrcMutation();

  const urc = useMemo(() => {
    if (!isEdit) return null;
    if (rawUrc?.data) return rawUrc.data;
    if (rawUrc?._id || rawUrc?.id) return rawUrc;
    const list = Array.isArray(urcsList) ? urcsList : [];
    return list.find((item) => String(item._id || item.id) === String(id)) || null;
  }, [isEdit, rawUrc, urcsList, id]);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    person: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    active: true,
  });
  const [link, setLink] = useState(emptyOrgLink());
  const [login, setLogin] = useState(emptyLogin());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!urc) return;
    setFormData({
      name: urc.name || '',
      code: urc.code || '',
      person: urc.person || urc.contact?.person || '',
      email: urc.email || urc.contact?.email || '',
      phone: urc.phone || urc.contact?.phone || '',
      address: urc.address || urc.contact?.address || '',
      city: urc.city || urc.depotId?.city || '',
      pincode: urc.pincode || '',
      active: urc.active ?? true,
    });
    setLink((prev) => ({
      ...prev,
      state: normState(urc.state || urc.depotId?.state),
      depotId: urc.depotId?._id || urc.depotId?.id || urc.depotId || '',
    }));
  }, [urc]);

  const set = (patch) => setFormData((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name.trim()) return setErrorMsg(isHindi ? 'यूआरसी कैंटीन का नाम आवश्यक है।' : 'URC Canteen Name is required.');
    if (!formData.code.trim()) return setErrorMsg(isHindi ? 'यूआरसी कोड आवश्यक है।' : 'URC Code is required.');
    const cleanPincode = formData.pincode.trim();
    if (cleanPincode && !/^\d{6}$/.test(cleanPincode)) {
      return setErrorMsg(isHindi ? 'पिनकोड एक मान्य 6-अंकीय संख्या होनी चाहिए।' : 'Pincode must be a valid 6-digit number.');
    }
    const linkErr = validateOrgLink(ROLE, link, isHindi);
    if (linkErr) return setErrorMsg(linkErr);

    const base = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      person: formData.person.trim() || undefined,
      email: formData.email.trim() || undefined,
      phone: formData.phone.trim() || undefined,
      address: formData.address.trim() || undefined,
      city: formData.city.trim() || undefined,
      pincode: cleanPincode || undefined,
      state: normState(link.state) || undefined,
      active: formData.active,
    };

    try {
      if (isEdit) {
        await updateUrc({ id, ...base, depotId: link.depotId }).unwrap();
        navigate(`/csd/urcs/${id}`, { state: { toast: isHindi ? `✓ यूआरसी कैंटीन "${base.name}" सफलतापूर्वक अपडेट हुई।` : `✓ URC Canteen "${base.name}" updated successfully.` } });
        return;
      }

      const loginErr = validateLogin(login, isHindi);
      if (loginErr) return setErrorMsg(loginErr);

      await createOrgAccount({
        role: ROLE,
        ...base,
        username: login.username.trim(),
        password: login.password,
        ...orgLinkPayload(ROLE, link),
      }).unwrap();
      navigate('/csd/urcs', { state: { toast: isHindi ? `✓ यूआरसी "${base.name}" लॉगिन "${login.username.trim()}" के साथ पंजीकृत हुई।` : `✓ URC "${base.name}" registered with login "${login.username.trim()}".` } });
    } catch (err) {
      setErrorMsg(orgErrorMessage(err, isHindi ? 'यूआरसी रिकॉर्ड सहेजने में विफल।' : 'Failed to save URC record.'));
    }
  };

  if (isEdit && isLoadingUrc) return <Loader label={isHindi ? 'यूआरसी कैंटीन प्रोफ़ाइल विवरण लोड हो रहा है...' : 'Loading URC Canteen profile details...'} />;

  return (
    <div className="csd-module-page">
      <PageHeader
        title={isEdit ? (isHindi ? `यूआरसी संपादित करें: ${formData.name || urc?.name || 'लोड हो रहा है...'}` : `Edit URC: ${formData.name || urc?.name || 'Loading...'}`) : (isHindi ? 'यूनिट रन कैंटीन (URC) पंजीकृत करें' : 'Register Unit Run Canteen (URC)')}
        subtitle={isHindi ? 'यूआरसी, उसका मूल डिपो और यूआरसी लॉगिन एक साथ कॉन्फ़िगर करें' : 'Configure the URC, its parent depot, and URC login credentials together'}
        breadcrumbs={[
          { label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' },
          { label: isHindi ? 'यूआरसी रजिस्ट्री' : 'URCs Registry', href: '/csd/urcs' },
          { label: isEdit ? (isHindi ? 'यूआरसी संपादित करें' : 'Edit URC') : (isHindi ? 'नई यूआरसी जोड़ें' : 'Add New URC') },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/csd/urcs')}>
            <ArrowLeft size={14} className="mr-xs" /> {isHindi ? 'यूआरसी पर वापस जाएं' : 'Back to URCs'}
          </Button>
        }
      />

      {errorMsg && (
        <div className="alert alert-danger mb-3 flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <Shield size={18} className="text-brand" /> {isHindi ? 'कैंटीन पहचान एवं मूल डिपो' : 'Canteen Identification & Parent Depot'}
            </h3>
            <p className="micro muted">{isHindi ? 'राज्य चुनें और उस राज्य के सक्रिय डिपो में से मूल डिपो चुनें' : 'Select a state and choose the parent depot for this URC'}</p>
          </div>
          <div className="grid-2-col gap-3 mb-3">
            <div>
              <label className="form-label required">{isHindi ? 'यूआरसी कैंटीन का नाम' : 'URC Canteen Name'}</label>
              <input className="form-control" required value={formData.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Kanpur URC 01" />
            </div>
            <div>
              <label className="form-label required">{isHindi ? 'यूआरसी कोड' : 'URC Code'}</label>
              <input
                className="form-control font-mono font-bold"
                required
                value={formData.code}
                onChange={(e) => set({ code: e.target.value.toUpperCase() })}
                placeholder="e.g. URC-KNP-001"
              />
            </div>
          </div>
          <OrgLinkFields role={ROLE} value={link} onChange={setLink} />
        </Card>

        {!isEdit && (
          <Card className="mb-3">
            <div className="card-header border-bottom pb-2 mb-3">
              <h3 className="card-title flex items-center gap-2">
                <Lock size={18} className="text-brand" /> {isHindi ? 'यूआरसी लॉगिन क्रेडेंशियल' : 'URC Login Credentials'}
              </h3>
              <p className="micro muted">{isHindi ? 'यूआरसी इस उपयोगकर्ता नाम/पासवर्ड का उपयोग करके लॉगिन करेगा (भूमिका: यूआरसी)' : 'The URC will log in using this username and password (Role: URC)'}</p>
            </div>
            <LoginFields value={login} onChange={setLogin} />
          </Card>
        )}

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <Mail size={18} className="text-brand" /> {isHindi ? 'कैंटीन अधिकारी / नोडल संपर्क' : 'Canteen Officer / Nodal Contact'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'कैंटीन अधिकारी / OIC' : 'Canteen Officer / OIC'}</label>
              <input className="form-control" value={formData.person} onChange={(e) => set({ person: e.target.value })} />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'आधिकारिक ईमेल' : 'Official Email'}</label>
              <input type="email" className="form-control" value={formData.email} onChange={(e) => set({ email: e.target.value })} />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'फ़ोन (10 अंक)' : 'Phone (10 digit)'}</label>
              <input type="tel" maxLength={10} className="form-control" value={formData.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
          </div>
        </Card>

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <MapPin size={18} className="text-brand" /> {isHindi ? 'स्थान' : 'Location'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'स्टेशन / शहर' : 'Station / City'}</label>
              <input className="form-control" value={formData.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'पिनकोड' : 'Pincode'}</label>
              <input
                className="form-control font-mono"
                maxLength={6}
                placeholder={isHindi ? '6-अंकीय पिनकोड' : '6-digit pincode'}
                value={formData.pincode}
                onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '') })}
              />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'पता' : 'Address'}</label>
              <input className="form-control" value={formData.address} onChange={(e) => set({ address: e.target.value })} />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 p-3 bg-subtle rounded border">
            <input
              type="checkbox"
              id="urcActiveStatus"
              checked={formData.active}
              onChange={(e) => set({ active: e.target.checked })}
              style={{ width: 18, height: 18, cursor: 'pointer' }}
            />
            <label htmlFor="urcActiveStatus" className="form-label mb-0 font-medium" style={{ cursor: 'pointer' }}>
              {isHindi ? 'सक्रिय यूनिट रन कैंटीन' : 'Active Unit Run Canteen'}
            </label>
          </div>
        </Card>

        <div className="flex justify-between items-center mt-4 mb-4">
          <Button type="button" variant="outline" onClick={() => navigate('/csd/urcs')}>
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button type="submit" variant="primary" disabled={isCreating || isUpdating} className="flex items-center gap-2 px-4">
            <Save size={16} />
            {isCreating || isUpdating ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : isEdit ? (isHindi ? 'यूआरसी रिकॉर्ड अपडेट करें' : 'Update URC Record') : (isHindi ? 'यूआरसी पंजीकृत करें' : 'Register URC')}
          </Button>
        </div>
      </form>
    </div>
  );
}
