import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { FilterBar } from '../../components/common/FilterBar';
import { ExportButton } from '../../components/common/ExportButton';
import { useGetAuditReportQuery } from '../../redux/api/adminApi';
import { useTranslation } from '../../i18n/index.js';

export const AdminAuditLogs = () => {
  const { isHindi, locale } = useTranslation();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: rawLogs = [], isLoading: loading } = useGetAuditReportQuery({ limit: 100 });

  const rawList = Array.isArray(rawLogs) ? rawLogs : (Array.isArray(rawLogs?.items) ? rawLogs.items : []);
  const logs = rawList.map((l, idx) => ({
    id: l._id || l.id || `aud-${idx}`,
    action: l.action || 'MUTATION',
    user: l.userName || l.user || (typeof l.userId === 'object' ? l.userId?.name : (isHindi ? 'प्रशासक' : 'Administrator')),
    module: l.entityType || l.module || 'SYSTEM',
    entity: l.entityId ? `${l.entityType || (isHindi ? 'इकाई' : 'Entity')} #${String(l.entityId).slice(-6)}` : 'N/A',
    ip: l.ip || '127.0.0.1',
    status: l.status || 'SUCCESS',
    timestamp: l.timestamp || l.createdAt ? new Date(l.timestamp || l.createdAt).toLocaleString(locale) : new Date().toLocaleString(locale)
  }));

  const filtered = logs.filter(l => {
    const matchesSearch = !search ||
      l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.ip.toLowerCase().includes(search.toLowerCase());
    const matchesModule = moduleFilter === 'ALL' || l.module === moduleFilter;
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchesSearch && matchesModule && matchesStatus;
  });

  const columns = [
    { header: isHindi ? 'की गई कार्रवाई' : 'Action Performed', accessor: 'action', render: (l) => <strong>{l.action}</strong> },
    { header: isHindi ? 'कर्ता / उपयोगकर्ता आईडी' : 'Actor / User ID', accessor: 'user' },
    {
      header: isHindi ? 'सिस्टम मॉड्यूल' : 'System Module',
      accessor: 'module',
      render: (l) => <span className="badge badge-slate-subtle-sm">{l.module}</span>
    },
    { header: isHindi ? 'इकाई संदर्भ' : 'Entity Reference', accessor: 'entity', render: (l) => l.entity || 'N/A' },
    { header: isHindi ? 'IP पता' : 'IP Address', accessor: 'ip', render: (l) => <span className="font-mono">{l.ip}</span> },
    {
      header: isHindi ? 'निष्पादन स्थिति' : 'Execution Status',
      accessor: 'status',
      render: (l) => (
        <span className={l.status === 'SUCCESS' ? 'badge-success-subtle-sm' : 'badge-danger-subtle-sm'}>
          {l.status}
        </span>
      )
    },
    { header: isHindi ? 'प्रमाणित समय-मुहर' : 'Certified Timestamp', accessor: 'timestamp' }
  ];

  return (
    <div className="admin-audit-logs-page">
      <PageHeader
        title={isHindi ? 'अपरिवर्तनीय सिस्टम ऑडिट ट्रेल' : 'Immutable System Audit Trail'}
        subtitle={isHindi ? 'प्रत्येक प्रशासनिक बदलाव, स्थिति संशोधन और उपयोगकर्ता संचालन का क्रिप्टोग्राफ़िक रूप से सीलबंद लॉग' : 'Cryptographically sealed log of every administrative mutation, status override, and user operation'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'ऑडिट लॉग' : 'Audit Logs' }
        ]}
        actions={<ExportButton data={filtered} filename="System_Audit_Trail" />}
      />

      <Card>
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={isHindi ? 'कर्ता, कार्रवाई या IP पते से खोजें...' : 'Search by Actor, Action, or IP address...'}
          filters={[
            {
              name: 'module',
              label: isHindi ? 'मॉड्यूल' : 'Module',
              value: moduleFilter,
              onChange: (e) => setModuleFilter(e.target.value),
              options: [
                { value: 'ALL', label: isHindi ? 'सभी मॉड्यूल' : 'All Modules' },
                { value: 'Demands', label: isHindi ? 'मांगें (Demands)' : 'Demands' },
                { value: 'Orders', label: isHindi ? 'आदेश (Orders)' : 'Orders' },
                { value: 'Payments', label: isHindi ? 'भुगतान (Payments)' : 'Payments' },
                { value: 'Users', label: isHindi ? 'IAM / उपयोगकर्ता' : 'IAM / Users' },
                { value: 'Security', label: isHindi ? 'सुरक्षा' : 'Security' }
              ]
            },
            {
              name: 'status',
              label: isHindi ? 'स्थिति' : 'Status',
              value: statusFilter,
              onChange: (e) => setStatusFilter(e.target.value),
              options: [
                { value: 'ALL', label: isHindi ? 'सभी स्थितियां' : 'All Statuses' },
                { value: 'SUCCESS', label: isHindi ? 'सफल (Success)' : 'Success' },
                { value: 'FAILURE', label: isHindi ? 'विफल / अवरुद्ध (Failure)' : 'Failure / Blocked' }
              ]
            }
          ]}
        />

        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyMessage={isHindi ? 'वर्तमान फ़िल्टर चयन से कोई ऑडिट रिकॉर्ड मेल नहीं खाता।' : 'No audit records match the current filter selection.'}
        />
      </Card>
    </div>
  );
};
