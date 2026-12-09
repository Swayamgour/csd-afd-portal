import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { useTranslation } from '../../i18n/index.js';

export const AdminProfile = () => {
  const { isHindi } = useTranslation();
  const { user } = useAuth();

  return (
    <div className="admin-profile-page">
      <PageHeader
        title={isHindi ? 'सिस्टम प्रशासक क्रेडेंशियल' : 'System Administrator Credentials'}
        subtitle={isHindi ? 'क्रिप्टोग्राफ़िक कुंजी फ़िंगरप्रिंट, सुरक्षा मंजूरी और मूल प्राधिकरण प्रोफ़ाइल' : 'Cryptographic key fingerprint, security clearance, and root authorization profile'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'प्रोफ़ाइल' : 'Profile' }
        ]}
      />

      <div className="admin-profile-layout">
        <Card title={isHindi ? 'मूल सुरक्षा प्रमुख' : 'Root Security Principal'}>
          <div className="text-center mb-xl">
            <div className="admin-root-avatar">
              SA
            </div>
            <h3 className="m-0 mb-xs">{user?.name || (isHindi ? 'सिस्टम प्रशासक' : 'System Administrator')}</h3>
            <span className="badge-superuser-pill">
              {isHindi ? 'सुपरयूज़र / पूर्ण प्राधिकार' : 'Superuser / Full Authority'}
            </span>
          </div>

          <div className="admin-principal-details">
            <div>
              <span className="portal-subtext-muted d-block fs-xs">{isHindi ? 'आधिकारिक प्रमुख' : 'OFFICIAL PRINCIPAL'}</span>
              <strong>admin@csdindia.gov.in</strong>
            </div>
            <div>
              <span className="portal-subtext-muted d-block fs-xs">{isHindi ? 'GPG कुंजी आईडी' : 'GPG KEY ID'}</span>
              <span className="font-mono">4A89 7DF1 92B0 CA14</span>
            </div>
            <div>
              <span className="portal-subtext-muted d-block fs-xs">{isHindi ? 'सुरक्षा मंजूरी' : 'SECURITY CLEARANCE'}</span>
              <span>{isHindi ? 'स्तर 1 गोपनीय (रक्षा मंत्रालय IT अवसंरचना)' : 'Level 1 Secret (MoD IT Infrastructure)'}</span>
            </div>
          </div>
        </Card>

        <Card title={isHindi ? 'मूल विशेषाधिकार एवं प्रत्यायोजन' : 'Root Privileges & Delegation'}>
          <div className="flex-col-gap-md">
            <div className="privileged-operations-box">
              <h4 className="m-0 mb-sm text-md">{isHindi ? 'विशेषाधिकार प्राप्त संचालन' : 'Privileged Operations'}</h4>
              <ul className="privileged-operations-list">
                <li>{isHindi ? 'वैश्विक टेनेंट उपयोगकर्ता प्रावधान, खाता समाप्ति और लॉकआउट ओवरराइड' : 'Global tenant user provisioning, account termination, and lockout overrides'}</li>
                <li>{isHindi ? 'आपातकालीन रखरखाव मोड सक्रिय करना और साइबर ट्रेजरी विराम' : 'Emergency maintenance mode triggering and cyber treasury pause'}</li>
                <li>{isHindi ? 'क्रिप्टोग्राफ़िक लॉग सत्यापन और अपरिवर्तनीय निर्यात' : 'Cryptographic log verification and immutable export'}</li>
                <li>{isHindi ? 'मोबाइल और वेब पर सिस्टम-व्यापी प्रसारण प्रेषण' : 'System-wide broadcast dispatch across mobile and web'}</li>
              </ul>
            </div>

            <div className="flex-end-gap-sm mt-md">
              <Button variant="outline">{isHindi ? 'SSH कीपेयर रोटेट करें' : 'Rotate SSH Keypair'}</Button>
              <Button variant="secondary">{isHindi ? '2FA बैकअप कोड पुनः जनरेट करें' : 'Regenerate 2FA Backup Codes'}</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
