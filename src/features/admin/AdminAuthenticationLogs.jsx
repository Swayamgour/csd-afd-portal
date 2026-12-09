import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { ExportButton } from '../../components/common/ExportButton';
import { useTranslation } from '../../i18n/index.js';

export const AdminAuthenticationLogs = () => {
  const { isHindi } = useTranslation();
  const [search, setSearch] = useState('');

  const authLogs = [
    { id: 'AUTH-9901', user: 'admin@csdindia.gov.in', method: isHindi ? 'पासवर्ड + OTP' : 'Password + OTP', ip: '10.0.12.4', location: 'New Delhi, India', userAgent: 'Chrome 128 / Windows', status: 'SUCCESS', time: '14 Oct 2024, 11:30:12' },
    { id: 'AUTH-9900', user: 'csd.ho@csdindia.gov.in', method: isHindi ? 'पासवर्ड + OTP' : 'Password + OTP', ip: '10.0.12.8', location: 'New Delhi, India', userAgent: 'Edge 126 / Windows', status: 'SUCCESS', time: '14 Oct 2024, 11:12:00' },
    { id: 'AUTH-9899', user: 'depot.delhi@csdindia.gov.in', method: isHindi ? 'पासवर्ड + OTP' : 'Password + OTP', ip: '14.139.58.12', location: 'Delhi Cantt, India', userAgent: 'Firefox 125 / Linux', status: 'SUCCESS', time: '14 Oct 2024, 10:45:33' },
    { id: 'AUTH-9898', user: 'unknown.intruder@proton.me', method: isHindi ? 'पासवर्ड (अमान्य)' : 'Password (Invalid)', ip: '185.220.101.5', location: 'Tor Exit Node / Frankfurt', userAgent: 'Python-requests/2.31', status: 'FAILED_BLOCKED', time: '14 Oct 2024, 10:05:14' },
    { id: 'AUTH-9897', user: 'subedar.singh@army.mil', method: isHindi ? 'पासवर्ड + SMS OTP' : 'Password + SMS OTP', ip: '152.57.12.90', location: 'Chandigarh, India', userAgent: 'Safari Mobile / iOS 17', status: 'SUCCESS', time: '14 Oct 2024, 09:30:45' }
  ];

  const columns = [
    { header: isHindi ? 'सत्र संदर्भ' : 'Session Ref', accessor: 'id', render: (a) => <strong>{a.id}</strong> },
    { header: isHindi ? 'प्रमाणित पहचान' : 'Authenticated Identity', accessor: 'user' },
    { header: isHindi ? 'प्रमाणीकरण विधि' : 'Auth Method', accessor: 'method' },
    { header: isHindi ? 'क्लाइंट IP पता' : 'Client IP Address', accessor: 'ip', render: (a) => <span className="font-mono">{a.ip}</span> },
    { header: isHindi ? 'भू-स्थान' : 'Geolocation', accessor: 'location' },
    { header: isHindi ? 'क्लाइंट यूज़र-एजेंट' : 'Client User-Agent', accessor: 'userAgent', render: (a) => <span className="portal-subtext-muted fs-xs">{a.userAgent}</span> },
    {
      header: isHindi ? 'परिणाम' : 'Outcome',
      accessor: 'status',
      render: (a) => (
        <span className={a.status === 'SUCCESS' ? 'badge-success-subtle-sm' : 'badge-danger-subtle-sm'}>
          {a.status}
        </span>
      )
    },
    { header: isHindi ? 'समय-मुहर' : 'Timestamp', accessor: 'time' }
  ];

  const filtered = authLogs.filter(a =>
    !search ||
    a.user.toLowerCase().includes(search.toLowerCase()) ||
    a.ip.toLowerCase().includes(search.toLowerCase()) ||
    a.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-auth-logs-page">
      <PageHeader
        title={isHindi ? 'प्रमाणीकरण एवं सत्र ऑडिट रिकॉर्ड' : 'Authentication & Session Audit Records'}
        subtitle={isHindi ? 'MFA सत्यापन टेलीमेट्री, टोकन अनुदान, विफल प्रयास ऑडिट और भौगोलिक विसंगति निगरानी' : 'MFA verification telemetry, token grants, failed challenge audits, and geographical anomaly monitoring'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'प्रमाणीकरण लॉग' : 'Authentication Logs' }
        ]}
        actions={<ExportButton data={filtered} filename="Authentication_Audit_Logs" />}
      />

      <Card>
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={isHindi ? 'उपयोगकर्ता ईमेल, IP या स्थान से प्रमाणीकरण लॉग खोजें...' : 'Search authentication logs by user email, IP, or location...'}
        />
        <DataTable columns={columns} data={filtered} />
      </Card>
    </div>
  );
};
