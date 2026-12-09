import React, { useState } from 'react';

import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import FilterBar from '../../components/common/FilterBar.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import { useGetAuthReportQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdLoginHistory() {
  const { isHindi, locale } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');

  const queryParams = {
    limit: 50,
    ...(searchTerm ? { q: searchTerm } : {}),
  };

  const { data: rawLogs = [], isLoading: loading } = useGetAuthReportQuery(queryParams);

  const rawList = Array.isArray(rawLogs) ? rawLogs : (Array.isArray(rawLogs?.items) ? rawLogs.items : []);
  const logs = rawList.map((l, idx) => ({
    id: l._id || l.id || `ses-${idx}`,
    username: l.identifier || l.username || (typeof l.userId === 'object' ? l.userId?.username : 'user@csd.gov.in'),
    name: typeof l.userId === 'object' ? (l.userId?.name || l.userId?.username) : (l.name || l.identifier || (isHindi ? 'उपयोगकर्ता' : 'User')),
    role: typeof l.userId === 'object' ? l.userId?.role : (l.role || 'USER'),
    loginMethod: l.strategy || l.event || 'Password + OTP',
    timestamp: l.at || l.createdAt ? new Date(l.at || l.createdAt).toLocaleString(locale) : new Date().toLocaleString(locale),
    ip: l.ip || '127.0.0.1',
    status: l.success ? 'Success' : 'Failed',
  }));

  const columns = [
    {
      header: isHindi ? 'सत्र संदर्भ' : 'Session Ref',
      accessor: 'id',
      render: (row) => <span className="font-mono font-semibold text-brand">{row.id}</span>
    },
    { header: isHindi ? 'खाता / सेवा सं.' : 'Account / Service No.', accessor: 'username', render: (row) => <span className="font-semibold">{row.username}</span> },
    { header: isHindi ? 'खाता धारक' : 'Account Holder', accessor: 'name' },
    { header: isHindi ? 'भूमिका अधिकार' : 'Role Authority', accessor: 'role' },
    { header: isHindi ? 'प्रमाणीकरण विधि' : 'Authentication Method', accessor: 'loginMethod' },
    { header: isHindi ? 'लॉगिन समय' : 'Login Timestamp', accessor: 'timestamp', render: (row) => <span className="small muted">{row.timestamp}</span> },
    { header: isHindi ? 'मूल IP / ISP' : 'Origin IP / ISP', accessor: 'ip', render: (row) => <span className="font-mono small">{row.ip}</span> },
    {
      header: isHindi ? 'परिणाम' : 'Outcome',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    }
  ];

  return (
    <div className="csd-login-history-page">
      <PageHeader
        title={isHindi ? 'प्रमाणीकरण एवं सत्र इतिहास' : 'Authentication & Session History'}
        subtitle={isHindi ? 'अधिकृत लॉगिन, 2FA OTP सत्यापन और स्वचालित ब्रूट-फ़ोर्स IP ब्लॉक की सुरक्षा निगरानी' : 'Security monitor tracking authorized logins, 2FA OTP validations, and automated brute-force IP blocks'}
      />

      <FilterBar
        hasActiveFilters={!!searchTerm}
        onReset={() => setSearchTerm('')}
      >
        <div className="flex-1 min-w-xs">
          <label className="form-label">{isHindi ? 'लॉगिन खोजें' : 'Search Logins'}</label>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={isHindi ? 'सेवा सं., नाम या IP पते से खोजें...' : 'Search by Service No, Name, or IP address...'}
            size="sm"
          />
        </div>
      </FilterBar>

      <Card>
        <DataTable
          columns={columns}
          data={logs}
          loading={loading}
        />
      </Card>
    </div>
  );
}
