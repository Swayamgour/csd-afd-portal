import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { useTranslation } from '../../i18n/index.js';

export const AdminSystemSettings = () => {
  const { isHindi } = useTranslation();
  const [settings, setSettings] = useState({
    sessionTimeout: '15',
    maxLoginAttempts: '5',
    mfaEnforcement: 'ENFORCED_FOR_OFFICIALS',
    maintenanceMode: false,
    auditRetentionDays: '365',
    cyberBackupCron: isHindi ? 'प्रतिदिन प्रातः 02:00 बजे IST' : 'Daily at 02:00 AM IST'
  });
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    setSavedMsg(isHindi ? 'वैश्विक सिस्टम पैरामीटर सभी नोड्स पर सिंक और प्रसारित किए गए।' : 'Global system parameters synchronized and broadcasted across nodes.');
    setTimeout(() => setSavedMsg(''), 4000);
  };

  return (
    <div className="admin-system-settings-page">
      <PageHeader
        title={isHindi ? 'सिस्टम पैरामीटर एवं पर्यावरण विन्यास' : 'System Parameters & Environment Configuration'}
        subtitle={isHindi ? 'वैश्विक टेनेंट टाइमआउट, MFA नीति लागू करना, ऑडिट प्रतिधारण और रखरखाव विंडो' : 'Global tenant timeouts, MFA policy enforcement, audit retention, and maintenance windows'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'सिस्टम सेटिंग्स' : 'System Settings' }
        ]}
      />

      {savedMsg && (
        <div className="alert alert-success mb-lg">✓ {savedMsg}</div>
      )}

      <form onSubmit={handleSave}>
        <div className="admin-settings-grid">
          
          <Card title={isHindi ? 'सत्र एवं प्रमाणीकरण नीति' : 'Session & Authentication Policy'}>
            <div className="flex-col-gap-md">
              <div className="admin-maintenance-box">
                <div className="flex-between-center">
                  <div>
                    <strong className="admin-maintenance-title">{isHindi ? 'पोर्टल भाषा प्राथमिकता' : 'Portal Language Preference'}</strong>
                    <div className="admin-maintenance-desc">
                      {isHindi ? 'समूचे पोर्टल इंटरफ़ेस के लिए अंग्रेज़ी या हिंदी चुनें।' : 'Switch portal interface between English and Hindi.'}
                    </div>
                  </div>
                  <LanguageSwitcher />
                </div>
              </div>
              <Select
                label={isHindi ? 'निष्क्रिय सत्र टाइमआउट' : 'Idle Session Timeout'}
                value={settings.sessionTimeout}
                onChange={(e) => setSettings({ ...settings, sessionTimeout: e.target.value })}
                options={[
                  { value: '10', label: isHindi ? '10 मिनट' : '10 Minutes' },
                  { value: '15', label: isHindi ? '15 मिनट (अनिवार्य सरकारी मानक)' : '15 Minutes (Mandatory Government Standard)' },
                  { value: '30', label: isHindi ? '30 मिनट' : '30 Minutes' }
                ]}
              />
              <Select
                label={isHindi ? 'अधिकतम लगातार विफल लॉगिन प्रयास' : 'Max Consecutive Failed Login Attempts'}
                value={settings.maxLoginAttempts}
                onChange={(e) => setSettings({ ...settings, maxLoginAttempts: e.target.value })}
                options={[
                  { value: '3', label: isHindi ? '3 प्रयास (सख्त)' : '3 Attempts (Strict)' },
                  { value: '5', label: isHindi ? '5 प्रयास (अनुशंसित)' : '5 Attempts (Recommended)' }
                ]}
              />
              <Select
                label={isHindi ? 'बहु-कारक प्रमाणीकरण (MFA)' : 'Multi-Factor Authentication (MFA)'}
                value={settings.mfaEnforcement}
                onChange={(e) => setSettings({ ...settings, mfaEnforcement: e.target.value })}
                options={[
                  { value: 'ENFORCED_FOR_OFFICIALS', label: isHindi ? 'सीएसडी, डिपो, OEM और एडमिन के लिए अनिवार्य' : 'Enforced for CSD, Depot, OEM & Admin' },
                  { value: 'ENFORCED_ALL', label: isHindi ? 'सभी उपयोगकर्ताओं के लिए अनिवार्य (लाभार्थियों सहित)' : 'Enforced for All Users (Including Beneficiaries)' }
                ]}
              />
            </div>
          </Card>

          <Card title={isHindi ? 'डेटा प्रतिधारण एवं रखरखाव' : 'Data Retention & Maintenance'}>
            <div className="flex-col-gap-md">
              <Input
                label={isHindi ? 'अपरिवर्तनीय ऑडिट लॉग प्रतिधारण (दिन)' : 'Immutable Audit Log Retention (Days)'}
                type="number"
                value={settings.auditRetentionDays}
                onChange={(e) => setSettings({ ...settings, auditRetentionDays: e.target.value })}
              />
              <Input
                label={isHindi ? 'स्वचालित साइबर बैकअप शेड्यूल' : 'Automated Cyber Backup Schedule'}
                value={settings.cyberBackupCron}
                readOnly
              />
              <div className="admin-maintenance-box">
                <div className="flex-between-center">
                  <div>
                    <strong className="admin-maintenance-title">{isHindi ? 'रखरखाव मोड (Maintenance Mode)' : 'Maintenance Mode'}</strong>
                    <div className="admin-maintenance-desc">
                      {isHindi ? 'लेजर अपग्रेड के दौरान सार्वजनिक आगंतुकों और लाभार्थियों को रखरखाव पृष्ठ पर पुनर्निर्देशित करता है।' : 'Redirects public visitors and beneficiaries to maintenance page during ledger upgrades.'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                    className="checkbox-lg"
                  />
                </div>
              </div>
            </div>
          </Card>

        </div>

        <div className="flex-end-gap-sm mt-xl">
          <Button variant="outline" type="button" onClick={() => window.location.reload()}>{isHindi ? 'बदलाव रद्द करें' : 'Discard Changes'}</Button>
          <Button type="submit">{isHindi ? 'सिस्टम कॉन्फ़िगरेशन सहेजें' : 'Save System Configuration'}</Button>
        </div>
      </form>
    </div>
  );
};
