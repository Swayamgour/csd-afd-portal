import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Save, AlertCircle, Mail, Lock, MapPin, FileText } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';

import {
  useGetOemsQuery,
  useGetOemByIdQuery,
  useUpdateOemMutation,
  useGetOrgMetaQuery,
  useCreateOrgAccountMutation,
} from '../../redux/api/orgApi.js';
import { LoginFields, emptyLogin, validateLogin, orgErrorMessage } from '../org/OrgLinkFields.jsx';
import { INDIAN_STATES } from '../../utils/locations.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

const EMPTY_FORM = {
  name: '',
  code: '',
  legalName: '',
  shortName: '',
  categoryId: '',
  vendorCode: '',
  firmCode: '',
  gstin: '',
  panNumber: '',
  person: '',
  email: '',
  phone: '',
  alternatePhone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  approvalStatus: 'APPROVED',
  active: true,
};

export default function OemFormPage() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: rawOem, isLoading: isLoadingOem } = useGetOemByIdQuery(id, { skip: !isEdit });
  const { data: oemsList } = useGetOemsQuery({}, { skip: !isEdit || Boolean(rawOem) });
  const { data: meta } = useGetOrgMetaQuery();
  const categories = meta?.categories || [];

  const [createOrgAccount, { isLoading: isCreating }] = useCreateOrgAccountMutation();
  const [updateOem, { isLoading: isUpdating }] = useUpdateOemMutation();

  const oem = useMemo(() => {
    if (!isEdit) return null;
    if (rawOem?.data) return rawOem.data;
    if (rawOem?._id || rawOem?.id) return rawOem;
    const list = Array.isArray(oemsList) ? oemsList : [];
    return list.find((item) => String(item._id || item.id) === String(id)) || null;
  }, [isEdit, rawOem, oemsList, id]);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [login, setLogin] = useState(emptyLogin());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!oem) return;
    setFormData({
      name: oem.name || '',
      code: oem.code || '',
      legalName: oem.legalName || '',
      shortName: oem.shortName || '',
      categoryId: String((oem.categoryIds || [])[0]?._id || (oem.categoryIds || [])[0] || ''),
      vendorCode: oem.vendorCode || '',
      firmCode: oem.firmCode || '',
      gstin: oem.gstin || oem.gstNumber || '',
      panNumber: oem.panNumber || '',
      person: oem.person || oem.contactPerson?.name || (typeof oem.contactPerson === 'string' ? oem.contactPerson : '') || '',
      email: oem.email || oem.contactPerson?.email || '',
      phone: oem.phone || oem.contactPerson?.phone || '',
      alternatePhone: oem.alternatePhone || '',
      address: oem.address || '',
      city: oem.city || '',
      state: oem.state || '',
      pincode: oem.pincode || '',
      approvalStatus: oem.approvalStatus || 'APPROVED',
      active: oem.active ?? oem.status === 'ACTIVE',
    });
  }, [oem]);

  const set = (patch) => setFormData((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const name = formData.name.trim();
    const code = formData.code.trim().toUpperCase();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();
    const pincode = formData.pincode.trim();
    const gstin = formData.gstin.trim().toUpperCase();
    const panNumber = formData.panNumber.trim().toUpperCase();

    if (!name) return setErrorMsg(isHindi ? 'OEM उद्यम का नाम आवश्यक है।' : 'OEM Enterprise Name is required.');
    if (!code) return setErrorMsg(isHindi ? 'सीएसडी OEM कोड आवश्यक है।' : 'CSD OEM Code is required.');
    if (!formData.categoryId) return setErrorMsg(isHindi ? 'कृपया श्रेणी प्रकार चुनें।' : 'Please select the Category Type.');
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setErrorMsg(isHindi ? 'कृपया एक मान्य ईमेल पता दर्ज करें।' : 'Please enter a valid email address.');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return setErrorMsg(isHindi ? 'मोबाइल नंबर एक मान्य 10-अंकीय भारतीय नंबर होना चाहिए।' : 'Mobile number must be a valid 10-digit Indian number.');
    if (pincode && !/^\d{6}$/.test(pincode)) return setErrorMsg(isHindi ? 'पिनकोड 6 अंकों का होना चाहिए।' : 'Pincode must be 6 digits.');
    if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)) {
      return setErrorMsg(isHindi ? 'GSTIN एक मान्य 15-वर्णों की GST संख्या होनी चाहिए।' : 'GSTIN must be a valid 15-character GST number.');
    }
    if (panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber)) {
      return setErrorMsg(isHindi ? 'पैन संख्या एक मान्य 10-वर्णों का PAN होना चाहिए (जैसे AAACH1234F)।' : 'PAN number must be a valid 10-character PAN (e.g. AAACH1234F).');
    }

    const base = {
      name,
      code,
      legalName: formData.legalName.trim() || name,
      shortName: formData.shortName.trim() || name,
      vendorCode: formData.vendorCode.trim(),
      firmCode: formData.firmCode.trim(),
      gstin,
      panNumber,
      person: formData.person.trim(),
      email,
      phone,
      alternatePhone: formData.alternatePhone.trim(),
      address: formData.address.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      pincode,
    };

    try {
      if (isEdit) {
        await updateOem({
          id,
          ...base,
          categoryIds: [formData.categoryId],
          approvalStatus: formData.approvalStatus,
          active: Boolean(formData.active),
          status: formData.active ? 'ACTIVE' : 'INACTIVE',
        }).unwrap();
        navigate(`/csd/oems/${id}`, { state: { toast: isHindi ? `✓ OEM "${base.name}" सफलतापूर्वक अपडेट किया गया।` : `✓ OEM "${base.name}" updated successfully.` } });
        return;
      }

      const loginErr = validateLogin(login, isHindi);
      if (loginErr) return setErrorMsg(loginErr);

      await createOrgAccount({
        role: 'OEM',
        ...base,
        categoryId: formData.categoryId,
        username: login.username.trim(),
        password: login.password,
      }).unwrap();
      navigate('/csd/oems', { state: { toast: isHindi ? `✓ OEM "${base.name}" लॉगिन "${login.username.trim()}" के साथ पंजीकृत हुआ।` : `✓ OEM "${base.name}" registered with login "${login.username.trim()}".` } });
    } catch (err) {
      setErrorMsg(orgErrorMessage(err, isHindi ? 'OEM रिकॉर्ड सहेजने में विफल। कृपया जांचें कि OEM कोड अद्वितीय है और पुनः प्रयास करें।' : 'Failed to save OEM record. Please verify that the OEM code is unique and try again.'));
    }
  };

  if (isEdit && isLoadingOem) return <Loader label={isHindi ? 'OEM प्रोफ़ाइल विवरण लोड हो रहा है...' : 'Loading OEM profile details...'} />;

  return (
    <div className="csd-module-page">
      <PageHeader
        title={isEdit ? (isHindi ? `OEM संपादित करें: ${formData.name || oem?.name || 'लोड हो रहा है...'}` : `Edit OEM: ${formData.name || oem?.name || 'Loading...'}`) : (isHindi ? 'नया निर्माता (OEM) पंजीकृत करें' : 'Register New Manufacturer (OEM)')}
        subtitle={isHindi ? 'निर्माता पहचान, वैधानिक पंजीकरण कोड, संपर्क बिंदु और स्थान प्रबंधित करें' : 'Manage manufacturer identity, statutory registration codes, contact focal point, and location'}
        breadcrumbs={[
          { label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' },
          { label: isHindi ? 'OEM रजिस्ट्री' : 'OEMs Registry', href: '/csd/oems' },
          { label: isEdit ? (isHindi ? 'OEM संपादित करें' : 'Edit OEM') : (isHindi ? 'नया OEM जोड़ें' : 'Add New OEM') },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/csd/oems')}>
            <ArrowLeft size={14} className="mr-xs" /> {isHindi ? 'OEM सूची पर वापस जाएं' : 'Back to OEMs'}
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
              <Building2 size={18} className="text-brand" /> {isHindi ? 'OEM पहचान एवं श्रेणी' : 'OEM Identity & Category'}
            </h3>
          </div>

          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label required">{isHindi ? 'OEM उद्यम का नाम' : 'OEM Enterprise Name'}</label>
              <input
                type="text"
                required
                placeholder="e.g. Honda Motorcycle & Scooter India"
                value={formData.name}
                onChange={(e) => set({ name: e.target.value })}
                className="form-control"
              />
            </div>
            <div>
              <label className="form-label required">{isHindi ? 'सीएसडी OEM कोड' : 'CSD OEM Code'}</label>
              <input
                type="text"
                required
                placeholder="e.g. HONDA"
                value={formData.code}
                onChange={(e) => set({ code: e.target.value.toUpperCase() })}
                className="form-control font-mono font-bold"
              />
            </div>
            <div>
              <label className="form-label required">{isHindi ? 'श्रेणी प्रकार' : 'Category Type'}</label>
              <select className="form-control" required value={formData.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">{isHindi ? '-- श्रेणी चुनें --' : '-- Select Category --'}</option>
                {categories.map((c) => (
                  <option key={String(c._id)} value={String(c._id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">{isHindi ? 'विधिक इकाई का नाम' : 'Legal Entity Name'}</label>
              <input
                type="text"
                placeholder={isHindi ? 'डिफ़ॉल्ट रूप से उद्यम का नाम' : 'Defaults to Enterprise Name'}
                value={formData.legalName}
                onChange={(e) => set({ legalName: e.target.value })}
                className="form-control"
              />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'संक्षिप्त नाम' : 'Short Name'}</label>
              <input
                type="text"
                placeholder="e.g. Honda"
                value={formData.shortName}
                onChange={(e) => set({ shortName: e.target.value })}
                className="form-control"
              />
            </div>
            {isEdit && (
              <div className="grid-2-col gap-2">
                <div>
                  <label className="form-label">{isHindi ? 'अनुमोदन स्थिति' : 'Approval Status'}</label>
                  <select
                    className="form-control"
                    value={formData.approvalStatus}
                    onChange={(e) => set({ approvalStatus: e.target.value })}
                  >
                    <option value="APPROVED">{isHindi ? 'स्वीकृत (APPROVED)' : 'APPROVED'}</option>
                    <option value="PENDING">{isHindi ? 'लंबित (PENDING)' : 'PENDING'}</option>
                    <option value="REJECTED">{isHindi ? 'अस्वीकृत (REJECTED)' : 'REJECTED'}</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">{isHindi ? 'पोर्टल स्थिति' : 'Portal Status'}</label>
                  <select
                    className="form-control"
                    value={formData.active ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(e) => set({ active: e.target.value === 'ACTIVE' })}
                  >
                    <option value="ACTIVE">{isHindi ? 'सक्रिय (ACTIVE)' : 'ACTIVE'}</option>
                    <option value="INACTIVE">{isHindi ? 'निष्क्रिय (INACTIVE)' : 'INACTIVE'}</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <FileText size={18} className="text-brand" /> {isHindi ? 'पंजीकरण एवं वैधानिक कोड' : 'Registration & Statutory Codes'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'विक्रेता कोड (Vendor Code)' : 'Vendor Code'}</label>
              <input
                type="text"
                placeholder="e.g. VND-HONDA-01"
                value={formData.vendorCode}
                onChange={(e) => set({ vendorCode: e.target.value })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'फ़र्म कोड (Firm Code)' : 'Firm Code'}</label>
              <input
                type="text"
                placeholder="e.g. FRM-001"
                value={formData.firmCode}
                onChange={(e) => set({ firmCode: e.target.value })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">GSTIN</label>
              <input
                type="text"
                maxLength={15}
                placeholder={isHindi ? '15-अक्षरों का GSTIN' : '15-character GSTIN'}
                value={formData.gstin}
                onChange={(e) => set({ gstin: e.target.value.toUpperCase() })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'पैन संख्या (PAN Number)' : 'PAN Number'}</label>
              <input
                type="text"
                maxLength={10}
                placeholder="e.g. AAACH1234F"
                value={formData.panNumber}
                onChange={(e) => set({ panNumber: e.target.value.toUpperCase() })}
                className="form-control font-mono"
              />
            </div>
          </div>
        </Card>

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <Mail size={18} className="text-brand" /> {isHindi ? 'संपर्क विवरण' : 'Contact Details'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'संपर्क व्यक्ति' : 'Contact Person'}</label>
              <input type="text" value={formData.person} onChange={(e) => set({ person: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'आधिकारिक ईमेल' : 'Official Email'}</label>
              <input type="email" value={formData.email} onChange={(e) => set({ email: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'प्राथमिक मोबाइल (10 अंक)' : 'Primary Mobile (10 digit)'}</label>
              <input
                type="tel"
                maxLength={10}
                value={formData.phone}
                onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'वैकल्पिक फ़ोन' : 'Alternate Phone'}</label>
              <input
                type="tel"
                maxLength={15}
                value={formData.alternatePhone}
                onChange={(e) => set({ alternatePhone: e.target.value })}
                className="form-control font-mono"
              />
            </div>
          </div>
        </Card>

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <MapPin size={18} className="text-brand" /> {isHindi ? 'कॉर्पोरेट स्थान' : 'Corporate Location'}
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">{isHindi ? 'शहर' : 'City'}</label>
              <input type="text" value={formData.city} onChange={(e) => set({ city: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">{isHindi ? 'राज्य' : 'State'}</label>
              <select className="form-control" value={formData.state} onChange={(e) => set({ state: e.target.value })}>
                <option value="">{isHindi ? '-- राज्य चुनें --' : '-- Select State --'}</option>
                {formData.state && !INDIAN_STATES.includes(formData.state) && (
                  <option value={formData.state}>{formData.state}</option>
                )}
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">{isHindi ? 'पिनकोड' : 'Pincode'}</label>
              <input
                type="text"
                maxLength={6}
                placeholder={isHindi ? '6-अंकीय पिनकोड' : '6-digit pincode'}
                value={formData.pincode}
                onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '') })}
                className="form-control font-mono"
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">{isHindi ? 'पंजीकृत पता' : 'Registered Address'}</label>
              <input
                type="text"
                placeholder={isHindi ? 'भवन, गली, औद्योगिक क्षेत्र...' : 'Building, street, industrial area...'}
                value={formData.address}
                onChange={(e) => set({ address: e.target.value })}
                className="form-control"
              />
            </div>
          </div>
        </Card>

        {!isEdit && (
          <Card className="mb-3">
            <div className="card-header border-bottom pb-2 mb-3">
              <h3 className="card-title flex items-center gap-2">
                <Lock size={18} className="text-brand" /> {isHindi ? 'OEM लॉगिन क्रेडेंशियल' : 'OEM Login Credentials'}
              </h3>
              <p className="micro muted">{isHindi ? 'OEM इस उपयोगकर्ता नाम/पासवर्ड का उपयोग करके लॉगिन करेगा (भूमिका: OEM)' : 'The OEM will log in using this username and password (Role: OEM)'}</p>
            </div>
            <LoginFields value={login} onChange={setLogin} />
          </Card>
        )}

        <div className="flex justify-between items-center mt-4 mb-4">
          <Button type="button" variant="outline" onClick={() => navigate('/csd/oems')}>
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button type="submit" variant="primary" disabled={isCreating || isUpdating} className="flex items-center gap-2 px-4">
            <Save size={16} />
            {isCreating || isUpdating ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : isEdit ? (isHindi ? 'OEM अपडेट करें' : 'Update OEM') : (isHindi ? 'OEM पंजीकृत करें' : 'Register OEM')}
          </Button>
        </div>
      </form>
    </div>
  );
}
