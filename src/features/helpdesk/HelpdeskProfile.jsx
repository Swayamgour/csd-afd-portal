import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskProfile = () => {
  const { isHindi } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="helpdesk-profile-page">
      <PageHeader
        title={isHindi ? 'हेल्पडेस्क अधिकारी क्रेडेंशियल' : 'Helpdesk Officer Credentials'}
        subtitle={isHindi ? 'परिचालन शिफ्ट पैरामीटर, एजेंट एक्सटेंशन और कतार आवंटन' : 'Operational shift parameters, agent extension, and queue assignments'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'प्रोफ़ाइल' : 'Profile' }
        ]}
      />

      <div className="portal-grid-sidebar-content">
        <Card title={isHindi ? 'अधिकारी पहचान' : 'Officer Identity'}>
          <div className="portal-avatar-wrapper mb-md">
            <div className="portal-avatar-circle">
              HD
            </div>
            <h3 className="portal-profile-name">{user?.name || (isHindi ? 'हेल्पडेस्क एजेंट' : 'Helpdesk Agent')}</h3>
            <span className="badge badge-warning-subtle">
              {isHindi ? 'स्तर 1 सहायता विशेषज्ञ' : 'Level 1 Support Specialist'}
            </span>
          </div>

          <div className="portal-flex-col-gap-sm-text">
            <div>
              <span className="helpdesk-label-muted">{isHindi ? 'एजेंट आईडी' : 'AGENT ID'}</span>
              <strong>HD-DEL-0419</strong>
            </div>
            <div>
              <span className="helpdesk-label-muted">{isHindi ? 'आधिकारिक ईमेल' : 'OFFICIAL EMAIL'}</span>
              <span>helpdesk.delhi@csdindia.gov.in</span>
            </div>
            <div>
              <span className="helpdesk-label-muted">{isHindi ? 'टेलीफ़ोनी एक्सटेंशन' : 'TELEPHONY EXTENSION'}</span>
              <strong>Ext: 4402 ({isHindi ? 'कतार: AFD-L1-सामान्य' : 'Queue: AFD-L1-General'})</strong>
            </div>
            <div>
              <span className="helpdesk-label-muted">{isHindi ? 'वर्तमान शिफ्ट' : 'CURRENT SHIFT'}</span>
              <span>{isHindi ? 'सामान्य शिफ्ट (09:00 - 17:30 IST)' : 'General Shift (09:00 - 17:30 IST)'}</span>
            </div>
          </div>
        </Card>

        <Card title={isHindi ? 'कतार अधिकार एवं अनुमतियाँ' : 'Queue Entitlements & Permissions'}>
          <div className="portal-flex-col-gap-md">
            <div className="portal-info-box">
              <h4 className="portal-box-title">{isHindi ? 'आवंटित कतारें' : 'Assigned Queues'}</h4>
              <div className="portal-tags-wrap">
                <span className="badge badge-info-subtle">{isHindi ? 'ePay विफलता मिलान' : 'ePay Failure Reconciliations'}</span>
                <span className="badge badge-info-subtle">{isHindi ? 'पात्रता सत्यापन (PBOR)' : 'Entitlement Verification (PBOR)'}</span>
                <span className="badge badge-info-subtle">{isHindi ? 'डीलर डिलीवरी विलंब' : 'Dealer Delivery Delays'}</span>
              </div>
            </div>

            <div className="portal-info-box">
              <h4 className="portal-box-title">{isHindi ? 'एस्केलेशन प्रोटोकॉल प्राधिकार' : 'Escalation Protocol Authority'}</h4>
              <p className="portal-box-desc">
                {isHindi
                  ? 'भुगतान गेटवे टाइमआउट सत्यापन पर सीधे स्तर 2 तकनीकी टीम को एस्केलेट करने के लिए प्रमाणित। स्तर 3 और स्तर 4 एस्केलेशन के लिए पर्यवेक्षक अनुमोदन आवश्यक है।'
                  : 'Certified to escalate directly to Level 2 Technical Team upon payment gateway timeout verification. Level 3 and Level 4 escalations require Supervisor endorsement.'}
              </p>
            </div>

            <div className="portal-flex-end mt-md">
              <Button variant="outline">{isHindi ? 'कतार शिफ्ट संशोधन का अनुरोध करें' : 'Request Queue Shift Modification'}</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
