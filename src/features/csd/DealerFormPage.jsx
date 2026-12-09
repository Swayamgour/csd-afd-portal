import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Store, Save, AlertCircle, Lock } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';

import {
  useGetOrgDealerQuery,
  useCreateOrgAccountMutation,
  useUpdateDealerAccountMutation,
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
import { idOf } from '../../utils/ids.js';
import { useTranslation } from '../../i18n/index.js';

const ROLE = 'DEALER';
export default function DealerFormPage() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: dealer, isLoading: isLoadingDealer } = useGetOrgDealerQuery(id, { skip: !isEdit });

  const [createOrgAccount, { isLoading: isCreating }] = useCreateOrgAccountMutation();
  const [updateDealerAccount, { isLoading: isUpdating }] = useUpdateDealerAccountMutation();

  const [formData, setFormData] = useState({ name: '', code: '' });
  const [link, setLink] = useState(emptyOrgLink());
  const [login, setLogin] = useState(emptyLogin());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!dealer) return;
    const depot = (dealer.depots || [])[0];
    setFormData({ name: dealer.name || '', code: dealer.code || '' });
    setLink({
      ...emptyOrgLink(),
      oemId: idOf(dealer.oemId),
      depotId: idOf(depot),
      state: normState(depot?.state || dealer.state),
    });
  }, [dealer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name.trim()) return setErrorMsg(isHindi ? 'डीलरशिप का नाम आवश्यक है।' : 'Dealership Name is required.');
    if (!formData.code.trim()) return setErrorMsg(isHindi ? 'डीलर कोड आवश्यक है।' : 'Dealer Code is required.');
    const linkErr = validateOrgLink(ROLE, link, isHindi);
    if (linkErr) return setErrorMsg(linkErr);

    const base = { name: formData.name.trim(), code: formData.code.trim().toUpperCase() };

    try {
      if (isEdit) {
        await updateDealerAccount({ id, ...base, ...orgLinkPayload(ROLE, link) }).unwrap();
        navigate('/csd/dealers', { state: { toast: isHindi ? `✓ डीलरशिप "${base.name}" सफलतापूर्वक अपडेट की गई।` : `✓ Dealership "${base.name}" updated successfully.` } });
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
      navigate('/csd/dealers', { state: { toast: isHindi ? `✓ डीलरशिप "${base.name}" लॉगिन "${login.username.trim()}" के साथ पंजीकृत हुई।` : `✓ Dealership "${base.name}" registered with login "${login.username.trim()}".` } });
    } catch (err) {
      setErrorMsg(orgErrorMessage(err, isHindi ? 'डीलरशिप रिकॉर्ड सहेजने में विफल।' : 'Failed to save Dealership record.'));
    }
  };

  if (isEdit && isLoadingDealer) return <Loader label={isHindi ? 'डीलरशिप प्रोफ़ाइल विवरण लोड हो रहा है...' : 'Loading Dealership profile details...'} />;

  const saving = isCreating || isUpdating;

  return (
    <div className="csd-module-page">
      <PageHeader
        title={isEdit ? (isHindi ? `डीलरशिप संपादित करें: ${formData.name || dealer?.name || 'लोड हो रहा है...'}` : `Edit Dealership: ${formData.name || dealer?.name || 'Loading...'}`) : (isHindi ? 'अधिकृत डीलरशिप पंजीकृत करें' : 'Register Authorized Dealership')}
        subtitle={isHindi ? 'डीलर को उसके OEM और क्षेत्रीय डिपो से मैप करें' : 'Map the dealer to its authorized OEM and regional depot'}
        breadcrumbs={[
          { label: isHindi ? 'कैटलॉग मास्टर' : 'Catalog Master', href: '/csd/products' },
          { label: isHindi ? 'डीलर नेटवर्क' : 'Dealer Network', href: '/csd/dealers' },
          { label: isEdit ? (isHindi ? 'डीलर संपादित करें' : 'Edit Dealer') : (isHindi ? 'नया डीलर जोड़ें' : 'Add New Dealer') },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/csd/dealers')}>
            <ArrowLeft size={14} className="mr-xs" /> {isHindi ? 'डीलरों पर वापस जाएं' : 'Back to Dealers'}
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
              <Store size={18} className="text-brand" /> {isHindi ? 'डीलर विवरण' : 'Dealer Details'}
            </h3>
          </div>
          <div className="grid-2-col gap-3 mb-3">
            <div>
              <label className="form-label required">{isHindi ? 'डीलरशिप का नाम' : 'Dealership Name'}</label>
              <input className="form-control" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div>
              <label className="form-label required">{isHindi ? 'डीलर कोड' : 'Dealer Code'}</label>
              <input
                className="form-control font-mono font-bold"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. DLR-KNP-001"
              />
            </div>
          </div>
          <OrgLinkFields role={ROLE} value={link} onChange={setLink} />
        </Card>

        {!isEdit && (
          <Card className="mb-3">
            <div className="card-header border-bottom pb-2 mb-3">
              <h3 className="card-title flex items-center gap-2">
                <Lock size={18} className="text-brand" /> {isHindi ? 'डीलर लॉगिन क्रेडेंशियल' : 'Dealer Login Credentials'}
              </h3>
              <p className="micro muted">{isHindi ? 'डीलर इस उपयोगकर्ता नाम/पासवर्ड का उपयोग करके लॉगिन करेगा (भूमिका: डीलर)' : 'The dealer will log in using this username and password (Role: Dealer)'}</p>
            </div>
            <LoginFields value={login} onChange={setLogin} />
          </Card>
        )}

        <div className="flex justify-between items-center mt-4 mb-4">
          <Button type="button" variant="outline" onClick={() => navigate('/csd/dealers')}>
            {isHindi ? 'रद्द करें' : 'Cancel'}
          </Button>
          <Button type="submit" variant="primary" disabled={saving} className="flex items-center gap-2 px-4">
            <Save size={16} />
            {saving ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : isEdit ? (isHindi ? 'डीलर अपडेट करें' : 'Update Dealer') : (isHindi ? 'डीलर पंजीकृत करें' : 'Register Dealer')}
          </Button>
        </div>
      </form>
    </div>
  );
}
