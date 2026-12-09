import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import { useTranslation } from '../../i18n/index.js';


export default function CsdSettings() {
  const { isHindi } = useTranslation();
  const [toast, setToast] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [autoSanctionThreshold, setAutoSanctionThreshold] = useState('200000');

  const handleSave = () => {
    setToast(isHindi ? 'परिचालन मापदंड सफलतापूर्वक सहेजे गए।' : 'Operational parameters saved successfully.');
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="csd-settings-page">
      <PageHeader
        title={isHindi ? 'मुख्यालय परिचालन विन्यास' : 'Head Office Operational Configuration'}
        subtitle={isHindi ? 'राष्ट्रीय स्वीकृति नियम, वित्तीय सीमाएं और स्वचालित कोषागार एकीकरण ट्रिगर प्रबंधित करें' : 'Manage national sanction rules, financial limits, and automated treasury integration triggers'}
      />

      {toast && (
        <div className="alert-banner success mb-2 small" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid-2-col gap-2">
        <Card title={isHindi ? 'स्वीकृति व खरीद नियम' : 'Sanction & Procurement Rules'}>
          <div className="form-field mb-2">
            <label className="form-label">
              {isHindi ? 'स्वचालित दो-पहिया वाहन स्वीकृति सीमा (₹)' : 'Automated Two-Wheeler Sanction Ceiling (₹)'}
            </label>
            <input
              type="number"
              className="fld"
              value={autoSanctionThreshold}
              onChange={(e) => setAutoSanctionThreshold(e.target.value)}
            />
            <span className="micro muted">{isHindi ? 'यदि सेवा रिकॉर्ड 100% मेल खाते हैं तो इस सीमा से नीचे की मांगें मैनुअल जांच को बायपास करती हैं।' : 'Demands below this threshold bypass manual scrutiny if service records match 100%.'}</span>
          </div>

          <label className="checkbox-label between p-2 panel bg-bg cursor-pointer mb-3">
            <div>
              <span className="font-semibold small block">{isHindi ? 'सख्त डीलर शुल्क प्रवर्तन मोड' : 'Strict Dealer Fee Enforcement Mode'}</span>
              <span className="micro muted">{isHindi ? 'उन ऑर्डर को स्वतः चिह्नित करें जहां डीलर शुल्क स्वीकृत एक्स-शोरूम मूल्य से अधिक हो।' : 'Automatically flag orders where dealer charges exceed sanctioned ex-showroom.'}</span>
            </div>
            <input type="checkbox" defaultChecked />
          </label>

          <Button variant="primary" onClick={handleSave}>
            {isHindi ? 'परिचालन नियम सहेजें' : 'Save Operational Rules'}
          </Button>
        </Card>

        <Card title={isHindi ? 'सिस्टम सुरक्षा व पोर्टल रखरखाव' : 'System Security & Portal Maintenance'}>
          <div className="info-kv-list mb-3">
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'NIC रेलवायर गेटवे:' : 'NIC RailWire Gateway:'}</span>
              <span className="text-green font-semibold">● {isHindi ? 'परिचालन में' : 'Operational'}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'SBI साइबर कोषागार कनेक्टर:' : 'SBI Cyber Treasury Connector:'}</span>
              <span className="text-green font-semibold">● {isHindi ? 'सक्रिय (5 मिनट पोलिंग)' : 'Active (Polling 5m)'}</span>
            </div>
            <div className="kv-row between small py-1">
              <span className="muted">{isHindi ? 'UIDAI ई-केवाईसी सेवा:' : 'UIDAI e-KYC Service:'}</span>
              <span className="text-green font-semibold">● {isHindi ? 'परिचालन में' : 'Operational'}</span>
            </div>
          </div>

          <Button variant="outline" onClick={handleSave}>
            {isHindi ? 'कोषागार हार्टबीट सिंक करें' : 'Sync Treasury Heartbeat'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
