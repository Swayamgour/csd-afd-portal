import EntityLockerCard from '../../components/common/EntityLockerCard.jsx';
import React from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export default function DealerProfile() {
  const { isHindi } = useTranslation();
  const { user } = useAuth();
  const dealer = user?.dealer || {
    name: user?.dealershipName || 'SUPREME MOBILES PVT. LTD.- HISAR',
    code: user?.dealerCode || 'DLR-SUPREME-HSR',
    city: 'Hisar',
    state: 'HARYANA',
    address: 'Delhi Road, Near Model Town, Hisar, Haryana - 125001',
    phone: user?.mobile || '+91 98120 12345',
    email: user?.email || 'csd@suprememobileshisar.com'
  };

  return (
    <div className="dealer-profile-page">
      <PageHeader
        title={isHindi ? 'अधिकृत शोरूम प्रोफ़ाइल एवं अनुपालन' : 'Authorized Showroom Profile & Compliance'}
        subtitle={isHindi ? 'आधिकारिक डीलरशिप पंजीकरण और रक्षा मंत्रालय अनुपालन रेटिंग' : 'Official dealership registration and Ministry of Defence compliance rating'}
      />
      <div className="grid-2-col gap-2">
        <Card title={isHindi ? 'शोरूम संस्थागत विवरण' : 'Showroom Institutional Credentials'}>
          <div className="info-kv-list">
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'डीलरशिप का नाम:' : 'Dealership Name:'}</span>
              <span className="font-semibold text-navy">{dealer.name}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'सीएसडी डीलर कोड:' : 'CSD Dealer Code:'}</span>
              <span className="font-mono font-bold text-brand">{dealer.code}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'स्टेशन शहर / राज्य:' : 'Station City / State:'}</span>
              <span className="font-medium">{dealer.city ? `${dealer.city}, ${dealer.state}` : 'Hisar, Haryana'}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'शोरूम का पता:' : 'Showroom Address:'}</span>
              <span className="font-medium small">{dealer.address || (isHindi ? 'अभिलेख में शोरूम का पता' : 'Showroom Address on File')}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'नोडल प्रबंधक:' : 'Nodal Manager:'}</span>
              <span className="font-semibold">{user?.name}</span>
            </div>
            <div className="kv-row between small py-1 border-bottom">
              <span className="muted">{isHindi ? 'आधिकारिक ईमेल:' : 'Official Email:'}</span>
              <span className="font-mono">{dealer.email || user?.email}</span>
            </div>
            <div className="kv-row between small py-1">
              <span className="muted">{isHindi ? 'संपर्क फ़ोन:' : 'Contact Phone:'}</span>
              <span className="font-mono">{dealer.phone || user?.mobile}</span>
            </div>
          </div>
        </Card>

        <Card title={isHindi ? 'शून्य हैंडलिंग शुल्क वचनपत्र' : 'Zero Handling Fee Undertaking'}>
          <div className="panel p-3 bg-green-soft border-green small">
            <p className="font-bold text-green mb-1 row align-center gap-0-5">
              <ShieldCheck size={18} />
              <span>{isHindi ? '100% अनुपालन भागीदार · रक्षा मंत्रालय वचनपत्र' : '100% Compliant Partner · MoD Undertaking'}</span>
            </p>
            <p className="muted mb-2">
              {isHindi
                ? 'इस शोरूम ने वैधानिक वचनपत्र निष्पादित किया है कि रक्षा कार्मिकों पर कोई हैंडलिंग शुल्क, दस्तावेज़ शुल्क या अनिवार्य एक्सेसरी पैकेज लागू नहीं किया जाता है।'
                : 'This showroom has executed the statutory undertaking confirming that no handling charges, documentary fees, or mandatory accessory bundles are imposed on Defence personnel.'}
            </p>
            <div className="p-2 bg-white rounded border">
              <span className="micro muted block">{isHindi ? 'वैधानिक अनुपालन स्थिति' : 'Statutory Compliance Status'}</span>
              <span className="small font-semibold text-brand ic-inline"><CheckCircle2 size={14} /> {isHindi ? 'सभी सीएसडी दर रियायतें सख्ती से लागू' : 'All CSD Rate Concessions Strictly Applied'}</span>
            </div>
          </div>
        </Card>
      </div>
      <EntityLockerCard />
    </div>
  );
}
