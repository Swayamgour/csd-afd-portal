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

    if (!name) return setErrorMsg('OEM Enterprise Name is required.');
    if (!code) return setErrorMsg('CSD OEM Code is required.');
    if (!formData.categoryId) return setErrorMsg('Please select the Category Type.');
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setErrorMsg('Please enter a valid email address.');
    if (phone && !/^[6-9]\d{9}$/.test(phone)) return setErrorMsg('Mobile number must be a valid 10-digit Indian number.');
    if (pincode && !/^\d{6}$/.test(pincode)) return setErrorMsg('Pincode must be 6 digits.');
    if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)) {
      return setErrorMsg('GSTIN must be a valid 15-character GST number.');
    }
    if (panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber)) {
      return setErrorMsg('PAN number must be a valid 10-character PAN (e.g. AAACH1234F).');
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
        navigate(`/csd/oems/${id}`, { state: { toast: `✓ OEM "${base.name}" updated successfully.` } });
        return;
      }

      const loginErr = validateLogin(login);
      if (loginErr) return setErrorMsg(loginErr);

      await createOrgAccount({
        role: 'OEM',
        ...base,
        categoryId: formData.categoryId,
        username: login.username.trim(),
        password: login.password,
      }).unwrap();
      navigate('/csd/oems', { state: { toast: `✓ OEM "${base.name}" registered with login "${login.username.trim()}".` } });
    } catch (err) {
      setErrorMsg(orgErrorMessage(err, 'Failed to save OEM record. Please verify that the OEM code is unique and try again.'));
    }
  };

  if (isEdit && isLoadingOem) return <Loader label="Loading OEM profile details..." />;

  return (
    <div className="csd-module-page">
      <PageHeader
        title={isEdit ? `Edit OEM: ${formData.name || oem?.name || 'Loading...'}` : 'Register New Manufacturer (OEM)'}
        subtitle="Manage manufacturer identity, statutory registration codes, contact focal point, and location"
        breadcrumbs={[
          { label: 'Catalog Master', href: '/csd/products' },
          { label: 'OEMs Registry', href: '/csd/oems' },
          { label: isEdit ? 'Edit OEM' : 'Add New OEM' },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/csd/oems')}>
            <ArrowLeft size={14} className="mr-xs" /> Back to OEMs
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
              <Building2 size={18} className="text-brand" /> OEM Identity & Category
            </h3>
          </div>

          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label required">OEM Enterprise Name</label>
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
              <label className="form-label required">CSD OEM Code</label>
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
              <label className="form-label required">Category Type</label>
              <select className="form-control" required value={formData.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={String(c._id)} value={String(c._id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Legal Entity Name</label>
              <input
                type="text"
                placeholder="Defaults to Enterprise Name"
                value={formData.legalName}
                onChange={(e) => set({ legalName: e.target.value })}
                className="form-control"
              />
            </div>
            <div>
              <label className="form-label">Short Name</label>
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
                  <label className="form-label">Approval Status</label>
                  <select
                    className="form-control"
                    value={formData.approvalStatus}
                    onChange={(e) => set({ approvalStatus: e.target.value })}
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Portal Status</label>
                  <select
                    className="form-control"
                    value={formData.active ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(e) => set({ active: e.target.value === 'ACTIVE' })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card className="mb-3">
          <div className="card-header border-bottom pb-2 mb-3">
            <h3 className="card-title flex items-center gap-2">
              <FileText size={18} className="text-brand" /> Registration & Statutory Codes
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">Vendor Code</label>
              <input
                type="text"
                placeholder="e.g. VND-HONDA-01"
                value={formData.vendorCode}
                onChange={(e) => set({ vendorCode: e.target.value })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">Firm Code</label>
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
                placeholder="15-character GSTIN"
                value={formData.gstin}
                onChange={(e) => set({ gstin: e.target.value.toUpperCase() })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">PAN Number</label>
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
              <Mail size={18} className="text-brand" /> Contact Details
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">Contact Person</label>
              <input type="text" value={formData.person} onChange={(e) => set({ person: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">Official Email</label>
              <input type="email" value={formData.email} onChange={(e) => set({ email: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">Primary Mobile (10 digit)</label>
              <input
                type="tel"
                maxLength={10}
                value={formData.phone}
                onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
                className="form-control font-mono"
              />
            </div>
            <div>
              <label className="form-label">Alternate Phone</label>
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
              <MapPin size={18} className="text-brand" /> Corporate Location
            </h3>
          </div>
          <div className="grid-3-col gap-3">
            <div>
              <label className="form-label">City</label>
              <input type="text" value={formData.city} onChange={(e) => set({ city: e.target.value })} className="form-control" />
            </div>
            <div>
              <label className="form-label">State</label>
              <select className="form-control" value={formData.state} onChange={(e) => set({ state: e.target.value })}>
                <option value="">-- Select State --</option>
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
              <label className="form-label">Pincode</label>
              <input
                type="text"
                maxLength={6}
                placeholder="6-digit pincode"
                value={formData.pincode}
                onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '') })}
                className="form-control font-mono"
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Registered Address</label>
              <input
                type="text"
                placeholder="Building, street, industrial area..."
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
                <Lock size={18} className="text-brand" /> OEM Login Credentials
              </h3>
              <p className="micro muted">Is username/password se OEM login karega (role: OEM)</p>
            </div>
            <LoginFields value={login} onChange={setLogin} />
          </Card>
        )}

        <div className="flex justify-between items-center mt-4 mb-4">
          <Button type="button" variant="outline" onClick={() => navigate('/csd/oems')}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isCreating || isUpdating} className="flex items-center gap-2 px-4">
            <Save size={16} />
            {isCreating || isUpdating ? 'Saving...' : isEdit ? 'Update OEM' : 'Register OEM'}
          </Button>
        </div>
      </form>
    </div>
  );
}
