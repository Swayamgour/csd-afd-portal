import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Warehouse, Save, AlertCircle, Mail, MapPin, Lock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';

import {
  useGetDepotsQuery,
  useGetDepotByIdQuery,
  useGetOrgMetaQuery,
  useCreateOrgAccountMutation,
  useUpdateDepotMutation,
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

const ROLE = 'DEPOT_OFFICIAL';

export default function DepotFormPage() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: rawDepot, isLoading: isLoadingDepot } = useGetDepotByIdQuery(id, { skip: !isEdit });
  const { data: depotsList } = useGetDepotsQuery({}, { skip: !isEdit || Boolean(rawDepot) });
  const { data: meta } = useGetOrgMetaQuery();

  const [createOrgAccount, { isLoading: isCreating }] = useCreateOrgAccountMutation();
  const [updateDepot, { isLoading: isUpdating }] = useUpdateDepotMutation();

  const depot = useMemo(() => {
    if (!isEdit) return null;
    if (rawDepot?.data) return rawDepot.data;
    if (rawDepot?._id || rawDepot?.id) return rawDepot;
    const list = Array.isArray(depotsList) ? depotsList : [];
    return list.find((item) => String(item._id || item.id) === String(id)) || null;
  }, [isEdit, rawDepot, depotsList, id]);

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
    if (!depot) return;
    setFormData({
      name: depot.name || '',
      code: depot.code || '',
      person: depot.person || depot.contact?.person || '',
      email: depot.email || depot.contact?.email || '',
      phone: depot.phone || depot.contact?.phone || '',
      address: depot.address || depot.contact?.address || '',
      city: depot.city || '',
      pincode: depot.pincode || '',
      active: depot.active ?? true,
    });
    setLink((prev) => ({
      ...prev,
      state: normState(depot.state || depot.priceZoneId?.state || (Array.isArray(depot.states) ? depot.states[0] : '')),
      priceZoneId: depot.priceZoneId?._id || depot.priceZoneId?.id || depot.priceZoneId || '',
      urcIds: (depot.urcIds || []).map((u) => String(u?._id || u?.id || u)),
    }));
  }, [depot]);

  const set = (patch) => setFormData((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const pincode = formData.pincode.trim();
    if (!formData.name.trim()) return setErrorMsg(isHindi ? 'डिपो का नाम आवश्यक है।' : 'Depot Name is required.');
    if (!formData.code.trim()) return setErrorMsg(isHindi ? 'डिपो कोड आवश्यक है।' : 'Depot Code is required.');
    if (pincode && !/^\d{6}$/.test(pincode)) return setErrorMsg(isHindi ? 'पिनकोड 6 अंकों का होना चाहिए।' : 'Pincode must be 6 digits.');
    const linkErr = validateOrgLink(ROLE, link, isHindi);
    if (linkErr) return setErrorMsg(linkErr);

    const base = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      person: formData.person.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      city: formData.city.trim(),
      pincode,
      active: formData.active,
    };

    try {
      if (isEdit) {
        // single price zone in the state -> pick it automatically
        const zones = meta?.states?.find((s) => s.state === normState(link.state))?.priceZones || [];
        const priceZoneId = link.priceZoneId || (zones.length === 1 ? zones[0]._id : undefined);
        await updateDepot({
          id,
          ...base,
          state: link.state,
          states: link.state ? [normState(link.state)] : [],
          urcIds: link.urcIds || [],
          ...(priceZoneId ? { priceZoneId } : {}),
        }).unwrap();
        navigate(`/csd/depots/${id}`, { state: { toast: isHindi ? `✓ डिपो "${base.name}" सफलतापूर्वक अपडेट किया गया।` : `✓ Depot "${base.name}" updated successfully.` } });
        return;
      }

      const loginErr = validateLogin(login, isHindi);
      if (loginErr) return setErrorMsg(loginErr);

      await createOrgAccount({
        role: ROLE,
        ...base,
        email: base.email || undefined,
        phone: base.phone || undefined,
        username: login.username.trim(),
        password: login.password,
        ...orgLinkPayload(ROLE, link),
      }).unwrap();
      navigate('/csd/depots', { state: { toast: isHindi ? `✓ डिपो "${base.name}" लॉगिन "${login.username.trim()}" के साथ पंजीकृत हुआ।` : `✓ Depot "${base.name}" registered with login "${login.username.trim()}".` } });
    } catch (err) {
      setErrorMsg(orgErrorMessage(err, isHindi ? 'डिपो रिकॉर्ड सहेजने में विफल।' : 'Failed to save depot record.'));
    }
  };

  if (isEdit && isLoadingDepot) return <Loader label={isHindi ? 'डिपो विवरण लोड हो रहा है...' : 'Loading Depot details...'} />;

  return (
    <div className="csd-module-page">
      <PageHeader
        title={isEdit ? (isHindi ? `डिपो संपादित करें: ${formData.name || depot?.name || 'लोड हो रहा है...'}` : `Edit Depot: ${formData.name || depot?.name || 'Loading...'}`) : (isHindi ? 'डिपो पंजीकृत करें' : 'Register Depot')}
        subtitle={isHindi ? 'डिपो, उसका राज्य और डिपो अधिकारी का लॉगिन एक साथ कॉन्फ़िगर करें' : 'Configure depot details, assigned state, and depot official credentials together'}
        breadcrumbs={[
          { label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' },
          { label: isHindi ? 'डिपो रजिस्ट्री' : 'Depots Registry', href: '/csd/depots' },
          { label: isEdit ? (isHindi ? 'डिपो संपादित करें' : 'Edit Depot') : (isHindi ? 'नया डिपो जोड़ें' : 'Add New Depot') },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/csd/depots')}>
            <ArrowLeft size={14} className="mr-xs" /> {isHindi ? 'डिपो पर वापस जाएं' : 'Back to Depots'}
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
              <Warehouse size={18} className="text-brand" /> {isHindi ? 'डिपो पहचान एवं राज्य' : 'Depot Identification & State'}
            </h3>
            <p className="micro muted">{isHindi ? 'डिपो का नाम, कोड और संबंधित राज्य दर्ज करें' : 'Enter depot name, code, and assigned state'}</p>
          </div>
          <div className="grid-2-col gap-3 mb-3">
            <div>
              <label className="form-label required">{isHindi ? 'डिपो का नाम' : 'Depot Name'}</label>
              <input className="form-control" required value={formData.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Kanpur Depot" />
            </div>
            <div>
              <label className="form-label required">{isHindi ? 'डिपो कोड' : 'Depot Code'}</label>
              <input
                className="form-control font-mono font-bold"
                required
                value={formData.code}
                onChange={(e) => set({ code: e.target.value.toUpperCase() })}
                placeholder="e.g. DEP-KNP-001"
              />
            </div>
          </div>
          <OrgLinkFields role={ROLE} value={link} onChange={setLink} />
        </Card>

        {!isEdit && (
          <Card className="mb-3">
            <div className="card-header border-bottom pb-2 mb-3">
              <h3 className="card-title flex items-center gap-2">
                <Lock size={18} className="text-brand" /> {isHindi ? 'डिपो लॉगिन क्रेडेंशियल' : 'Depot Login Credentials'}
              </h3>
              <p className="micro muted">{isHindi ? 'डिपो अधिकारी इस उपयोगकर्ता नाम/पासवर्ड का उपयोग करके लॉगिन करेगा (भूमिका: डिपो अधिकारी)' : 'The depot official will log in using this username and password (Role: Depot Official)'}</p>
            </div>
            <LoginFields value={login} onChange={setLogin} />
          </Card>
        )}

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <Mail size={18} className="text-brand" /> {isHindi ? 'संपर्क' : 'Contact'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'संपर्क व्यक्ति' : 'Contact Person'}</label>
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
              <MapPin size={18} className="text-brand" /> {isHindi ? 'पता' : 'Address'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'शहर' : 'City'}</label>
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
              id="depotActive"
              checked={formData.active}
              onChange={(e) => set({ active: e.target.checked })}
              style={{ width: 18, height: 18, cursor: 'pointer' }}
            />
            <label htmlFor="depotActive" className="form-label mb-0 font-medium" style={{ cursor: 'pointer' }}>
              {isHindi ? 'सक्रिय डिपो' : 'Active Depot'}
            </label>
          </div>
        </Card>

        <div className="flex justify-between items-center mt-4 mb-4">
          <Button type="button" variant="outline" onClick={() => navigate('/csd/depots')}>
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button type="submit" variant="primary" disabled={isCreating || isUpdating} className="flex items-center gap-2 px-4">
            <Save size={16} />
            {isCreating || isUpdating ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : isEdit ? (isHindi ? 'डिपो अपडेट करें' : 'Update Depot') : (isHindi ? 'डिपो पंजीकृत करें' : 'Register Depot')}
          </Button>
        </div>
      </form>
    </div>
  );
}
