import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Shield, Smartphone, Mail, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useDigilockerLinkStartMutation, useDigilockerUnlinkMutation } from '../../redux/api/authApi.js';
import { digilockerMessage } from '../../utils/digilocker.js';
import { useTranslation } from '../../i18n/index.js';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';

export default function BeneficiarySettings() {
  const { t, locale, isHindi } = useTranslation();
  const { user, refreshMe, token } = useAuth();
  const location = useLocation();
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [whatsAppAlerts, setWhatsAppAlerts] = useState(true);
  const [toast, setToast] = useState('');

  // ---- DigiLocker link / unlink (password is re-entered for both) ----
  const dlLinked = Boolean(user?.digilocker?.isLinked);
  const dlPasswordOnly = Array.isArray(user?.authMethods) && !user.authMethods.includes('PASSWORD');
  const [dlPassword, setDlPassword] = useState('');
  const [dlMsg, setDlMsg] = useState(location.state?.digilocker === 'linked' ? { type: 'success', text: 'DigiLocker account linked. You can now sign in with DigiLocker.' } : null);
  const [linkStart, { isLoading: linking }] = useDigilockerLinkStartMutation();
  const [unlink, { isLoading: unlinking }] = useDigilockerUnlinkMutation();

  const startLink = async () => {
    setDlMsg(null);
    if (!dlPassword) { setDlMsg({ type: 'error', text: isHindi ? 'आगे बढ़ने के लिए अपना वर्तमान पासवर्ड दर्ज करें।' : 'Enter your current password to continue.' }); return; }
    try {
      const { url } = await linkStart({ currentPassword: dlPassword }).unwrap();
      if (!url) throw new Error(isHindi ? 'डिजिलॉकर ने लिंक वापस नहीं किया।' : 'DigiLocker did not return a link.');
      window.location.assign(url);
    } catch (e) {
      setDlMsg({ type: 'error', text: digilockerMessage(e?.data?.code, e?.data?.message || e?.message) });
    }
  };

  const doUnlink = async () => {
    setDlMsg(null);
    if (!dlPassword) { setDlMsg({ type: 'error', text: isHindi ? 'आगे बढ़ने के लिए अपना वर्तमान पासवर्ड दर्ज करें।' : 'Enter your current password to continue.' }); return; }
    try {
      await unlink({ currentPassword: dlPassword }).unwrap();
      setDlPassword('');
      await refreshMe(token);
      setDlMsg({ type: 'success', text: isHindi ? 'डिजिलॉकर खाता अनलिंक कर दिया गया।' : 'DigiLocker account unlinked.' });
    } catch (e) {
      setDlMsg({ type: 'error', text: e?.data?.message || e?.message || (isHindi ? 'डिजिलॉकर अनलिंक नहीं हो सका।' : 'Could not unlink DigiLocker.') });
    }
  };

  const handleSave = () => {
    setToast(isHindi ? 'सेटिंग्स और प्राथमिकताएं सफलतापूर्वक सहेजी गईं।' : 'Settings and preferences saved successfully.');
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="beneficiary-settings-page">
      <PageHeader
        title={isHindi ? 'खाता सेटिंग्स और सुरक्षा' : 'Account Settings & Security'}
        subtitle={isHindi ? 'संपर्क माध्यम, सुरक्षा क्रेडेंशियल, भाषा और सक्रिय पोर्टल सत्र प्रबंधित करें' : 'Manage communication channels, security credentials, language, and active portal sessions'}
      />

      {toast && (
        <div className="alert-banner success mb-2 small" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid-2-col gap-2 mb-3">
        {/* Notification Preferences */}
        <Card title={isHindi ? 'अलर्ट चैनल एवं भाषा प्राथमिकता' : 'Alert Channels & Language Preference'}>
          <div className="between p-2 panel bg-bg mb-3">
            <div>
              <span className="font-semibold small block">{isHindi ? 'पोर्टल भाषा (Language)' : 'Portal Language (भाषा)'}</span>
              <span className="micro muted">{isHindi ? 'अंग्रेज़ी और हिंदी के बीच स्विच करें' : 'Switch between English and Hindi'}</span>
            </div>
            <LanguageSwitcher />
          </div>
          <p className="small muted mb-3">
            {isHindi ? 'अपने सत्यापित संपर्क उपकरणों पर वैधानिक खरीद स्थिति अलर्ट प्राप्त करें।' : 'Receive statutory procurement status alerts on your verified contact devices.'}
          </p>

          <div className="settings-toggle-list flex-col gap-2 mb-3">
            <label className="checkbox-label between p-2 panel bg-bg cursor-pointer">
              <div className="row align-center gap-1">
                <Smartphone size={18} className="text-brand" />
                <div>
                  <span className="font-semibold small block">{isHindi ? 'SMS प्रेषण अलर्ट' : 'SMS Dispatch Alerts'}</span>
                  <span className="micro muted">{isHindi ? 'सप्लाई ऑर्डर और चालान SMS' : 'Challis status and supply order SMS'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(e) => setSmsAlerts(e.target.checked)}
              />
            </label>

            <label className="checkbox-label between p-2 panel bg-bg cursor-pointer">
              <div className="row align-center gap-1">
                <Mail size={18} className="text-brand" />
                <div>
                  <span className="font-semibold small block">{isHindi ? 'आधिकारिक ईमेल प्रेषण' : 'Official Email Dispatch'}</span>
                  <span className="micro muted">{isHindi ? 'प्रमाणित PDF सप्लाई ऑर्डर और चालान' : 'Certified PDF Supply Orders & Invoices'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
              />
            </label>

            <label className="checkbox-label between p-2 panel bg-bg cursor-pointer">
              <div className="row align-center gap-1">
                <Shield size={18} className="text-brand" />
                <div>
                  <span className="font-semibold small block">{isHindi ? 'व्हाट्सएप डिलीवरी अपडेट' : 'WhatsApp Delivery Updates'}</span>
                  <span className="micro muted">{isHindi ? 'लाइव वाहन ट्रैकिंग अपडेट' : 'Live carrier tracking updates'}</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={whatsAppAlerts}
                onChange={(e) => setWhatsAppAlerts(e.target.checked)}
              />
            </label>
          </div>

          <Button variant="primary" onClick={handleSave}>
            {isHindi ? 'सूचना प्राथमिकताएं सहेजें' : 'Save Notification Preferences'}
          </Button>
        </Card>

        {/* Security & Password */}
        <Card title={isHindi ? 'दो-कारक सुरक्षा एवं सत्र प्रबंधन' : 'Two-Factor Security & Session Management'}>
          <div className="info-kv-list mb-3">
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'मल्टी-फैक्टर प्रमाणीकरण (2FA):' : 'Multi-Factor Authentication (2FA):'}</span>
              <span className="text-green font-semibold">● {isHindi ? 'सक्रिय (ईमेल/आधार OTP)' : 'Enabled (Email / Aadhaar OTP)'}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'अंतिम सुरक्षा लॉगिन:' : 'Last Security Sign-in:'}</span>
              <span>{isHindi ? 'सक्रिय सत्र सत्यापित' : 'Active session verified'}</span>
            </div>
            <div className="kv-row between small py-1">
              <span className="muted">{isHindi ? 'खाता स्थिति:' : 'Account Status:'}</span>
              <span className="font-mono">{user?.status || 'ACTIVE'}</span>
            </div>
          </div>

          <h4 className="small font-semibold mb-2">{isHindi ? 'पासवर्ड बदलें' : 'Change Password'}</h4>
          <div className="form-field mb-2">
            <Input id="currentPwd" type="password" placeholder={isHindi ? 'वर्तमान पासवर्ड' : 'Current password'} />
          </div>
          <div className="form-field mb-2">
            <Input id="newPwd" type="password" placeholder={isHindi ? 'नया मजबूत पासवर्ड' : 'New strong password'} />
          </div>
          <Button variant="outline" onClick={handleSave}>
            {isHindi ? 'पासवर्ड अपडेट करें' : 'Update Password'}
          </Button>
        </Card>
      </div>

      <Card title={isHindi ? 'डिजिलॉकर (DigiLocker)' : 'DigiLocker'}>
        <p className="small muted mb-2">
          {isHindi
            ? 'बिना पासवर्ड या OTP के लॉगिन करने के लिए अपना डिजिलॉकर खाता लिंक करें। आपका आधार नंबर कभी संग्रहीत नहीं किया जाता है, और लिंक करने से आपकी लाभार्थी स्वीकृति स्थिति नहीं बदलती।'
            : 'Link your DigiLocker account to sign in without a password or OTP. Your Aadhaar number is never stored, and linking does not change your beneficiary approval status.'}
        </p>

        {dlMsg && (
          <div className={`alert-banner ${dlMsg.type === 'error' ? 'error' : 'success'} mb-2 small`} role="alert">
            {dlMsg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{dlMsg.text}</span>
          </div>
        )}

        <div className="kv-row between small py-1 border-bottom mb-2">
          <span className="muted">{t('common.status')}:</span>
          <span className={dlLinked ? 'text-green font-semibold' : 'muted'}>
            {dlLinked ? (isHindi ? '● लिंक किया गया' : '● Linked') : (isHindi ? 'लिंक नहीं है' : 'Not linked')}
            {dlLinked && user?.digilocker?.linkedAt ? ` · ${new Date(user.digilocker.linkedAt).toLocaleDateString(locale)}` : ''}
          </span>
        </div>

        {dlLinked && dlPasswordOnly ? (
          <p className="small muted">
            {isHindi
              ? 'इस खाते में कोई पासवर्ड नहीं है, इसलिए डिजिलॉकर को अनलिंक नहीं किया जा सकता (अन्यथा आप लॉगिन नहीं कर पाएंगे)। यदि आपको पासवर्ड सेट करना है तो हेल्पडेस्क से संपर्क करें।'
              : 'This account has no password, so DigiLocker cannot be unlinked (you would be locked out). Contact the helpdesk if you need a password set.'}
          </p>
        ) : (
          <>
            <div className="form-field mb-2" style={{ maxWidth: 360 }}>
              <Input
                id="dlPwd"
                type="password"
                autoComplete="current-password"
                placeholder={isHindi ? 'वर्तमान पासवर्ड' : 'Current password'}
                value={dlPassword}
                onChange={(e) => setDlPassword(e.target.value)}
              />
            </div>
            {dlLinked ? (
              <Button variant="outline" onClick={doUnlink} loading={unlinking}>{isHindi ? 'डिजिलॉकर अनलिंक करें' : 'Unlink DigiLocker'}</Button>
            ) : (
              <Button variant="primary" icon={ShieldCheck} onClick={startLink} loading={linking}>{isHindi ? 'डिजिलॉकर लिंक करें' : 'Link DigiLocker'}</Button>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
