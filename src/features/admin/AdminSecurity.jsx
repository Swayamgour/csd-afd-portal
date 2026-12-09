import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { DataTable } from '../../components/common/DataTable';
import { useTranslation } from '../../i18n/index.js';

export const AdminSecurity = () => {
  const { isHindi } = useTranslation();
  const [whitelistIp, setWhitelistIp] = useState('');
  const [ips, setIps] = useState([
    { ip: '10.0.0.0/8', desc: 'Government NIC Core VPN', addedOn: '01 Jan 2024', status: 'ACTIVE' },
    { ip: '14.139.58.0/24', desc: 'CSD HQ Directorate Gateway', addedOn: '15 Feb 2024', status: 'ACTIVE' },
    { ip: '164.100.0.0/16', desc: 'State Data Center Hub', addedOn: '10 Mar 2024', status: 'ACTIVE' }
  ]);
  const [msg, setMsg] = useState('');

  const handleAddIp = (e) => {
    e.preventDefault();
    if (!whitelistIp) return;
    setIps([...ips, { ip: whitelistIp, desc: isHindi ? 'एडमिन श्वेत-सूचीबद्ध CIDR' : 'Admin White-listed CIDR', addedOn: isHindi ? 'आज' : 'Today', status: 'ACTIVE' }]);
    setWhitelistIp('');
    setMsg(isHindi ? 'CIDR सबनेट विश्वसनीय एंटरप्राइज़ परिधि में सफलतापूर्वक जोड़ा गया।' : 'CIDR subnet successfully appended to trusted enterprise perimeter.');
    setTimeout(() => setMsg(''), 4000);
  };

  const columns = [
    { header: isHindi ? 'IP / CIDR ब्लॉक' : 'IP / CIDR Block', accessor: 'ip', render: (i) => <code>{i.ip}</code> },
    { header: isHindi ? 'नेटवर्क विवरण' : 'Network Description', accessor: 'desc' },
    { header: isHindi ? 'जोड़ा गया दिनांक' : 'Added On', accessor: 'addedOn' },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (i) => <span className="text-success fw-semibold">{i.status}</span>
    }
  ];

  return (
    <div className="admin-security-page">
      <PageHeader
        title={isHindi ? 'सुरक्षा सुदृढ़ीकरण एवं नेटवर्क सीमा नियंत्रण' : 'Security Hardening & Network Boundary Control'}
        subtitle={isHindi ? 'IP CIDR श्वेतसूची, परिधि रक्षा, ब्रूट-फ़ोर्स शमन और सुरक्षा नीतियां प्रबंधित करें' : 'Manage IP CIDR whitelisting, perimeter defenses, brute-force mitigation, and security policies'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'सुरक्षा' : 'Security' }
        ]}
      />

      {msg && <div className="alert alert-success mb-lg">✓ {msg}</div>}

      <div className="admin-security-layout">
        <Card title={isHindi ? 'विश्वसनीय एंटरप्राइज़ IP श्वेतसूची (एडमिन एवं आधिकारिक एंडपॉइंट्स)' : 'Trusted Enterprise IP Whitelist (Admin & Official Endpoints)'}>
          <div className="mb-xl">
            <form onSubmit={handleAddIp} className="flex-gap-sm">
              <Input
                placeholder={isHindi ? 'IPv4 या CIDR दर्ज करें (जैसे 10.14.0.0/24)' : 'Enter IPv4 or CIDR (e.g. 10.14.0.0/24)'}
                value={whitelistIp}
                onChange={(e) => setWhitelistIp(e.target.value)}
                required
              />
              <Button type="submit">{isHindi ? 'विश्वसनीय IP जोड़ें' : 'Add Trusted IP'}</Button>
            </form>
          </div>
          <DataTable columns={columns} data={ips} />
        </Card>

        <Card title={isHindi ? 'स्वचालित रक्षा ढाल (Defense Shields)' : 'Automated Defense Shields'}>
          <div className="flex-col-gap-md fs-sm">
            <div className="shield-card-active">
              <strong className="shield-card-title-active">{isHindi ? 'DDoS शमन इंजन' : 'DDoS Mitigation Engine'}</strong>
              <span className="shield-card-desc-active">{isHindi ? 'Cloudflare और NIC साइबर सुरक्षा शील्ड प्रति IP 120 अनुरोध/मिनट तक ट्रैफ़िक को सक्रिय रूप से सीमित कर रहे हैं।' : 'Cloudflare & NIC Cyber Security Shield actively rate-limiting traffic to 120 req/min per IP.'}</span>
            </div>

            <div className="shield-card-default">
              <strong className="shield-card-title-default">{isHindi ? 'ब्रूट-फ़ोर्स रक्षक' : 'Brute-Force Guard'}</strong>
              <span className="shield-card-desc-default">{isHindi ? 'लगातार 5 अमान्य क्रेडेंशियल प्रयासों के बाद खाता 30 मिनट के लिए लॉक हो जाता है।' : 'Account locked for 30 minutes after 5 continuous invalid credential challenges.'}</span>
            </div>

            <div className="shield-card-default">
              <strong className="shield-card-title-default">{isHindi ? 'ऑडिट ट्रेल छेड़छाड़-रोधी सुरक्षा' : 'Audit Trail Tamper-Proofing'}</strong>
              <span className="shield-card-desc-default">{isHindi ? 'प्रत्येक ऑडिट लॉग प्रविष्टि पर SHA-256 HMAC क्रिप्टोग्राफ़िक श्रृंखला गणना की जाती है।' : 'SHA-256 HMAC cryptographic chain computed on every audit log insertion.'}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
