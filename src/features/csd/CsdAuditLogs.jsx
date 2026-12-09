import React, { useState } from 'react';

import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import FilterBar from '../../components/common/FilterBar.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Select from '../../components/common/Select.jsx';
import { useGetAuditReportQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdAuditLogs() {
  const { isHindi, locale } = useTranslation();
  const [moduleFilter, setModuleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const queryParams = {
    limit: 50,
    ...(moduleFilter !== 'All' ? { module: moduleFilter } : {}),
    ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
    ...(searchTerm ? { q: searchTerm } : {}),
  };

  const { data: rawLogs = [], isLoading: loading } = useGetAuditReportQuery(queryParams);

  const rawList = Array.isArray(rawLogs) ? rawLogs : (Array.isArray(rawLogs?.items) ? rawLogs.items : []);
  const logs = rawList.map((l, idx) => ({
    id: l._id || l.id || `aud-${idx}`,
    action: l.action || 'MUTATION',
    user: l.userName || l.user || (typeof l.userId === 'object' ? l.userId?.name : 'Administrator'),
    role: l.role || (typeof l.userId === 'object' ? l.userId?.role : 'ADMIN'),
    module: l.entityType || l.module || 'SYSTEM',
    entity: l.entityId ? `${l.entityType || (isHindi ? 'इकाई' : 'Entity')} #${String(l.entityId).slice(-6)}` : 'N/A',
    ip: l.ip || '127.0.0.1',
    status: l.status || 'Success',
    timestamp: l.timestamp || l.createdAt ? new Date(l.timestamp || l.createdAt).toLocaleString(locale) : new Date().toLocaleString(locale)
  }));

  const columns = [
    {
      header: isHindi ? 'ऑडिट आईडी' : 'Audit ID',
      accessor: 'id',
      render: (row) => <span className="font-mono font-semibold text-brand">{row.id}</span>
    },
    {
      header: isHindi ? 'उपयोगकर्ता एवं भूमिका' : 'User & Role',
      accessor: 'user',
      render: (row) => (
        <div>
          <span className="font-semibold block">{row.user}</span>
          <span className="micro muted">{row.role}</span>
        </div>
      )
    },
    {
      header: isHindi ? 'की गई कार्रवाई' : 'Action Taken',
      accessor: 'action',
      render: (row) => <span className="badge-pill badge-primary badge-sm font-mono">{row.action}</span>
    },
    { header: isHindi ? 'सिस्टम मॉड्यूल' : 'System Module', accessor: 'module' },
    { header: isHindi ? 'लक्षित इकाई' : 'Target Entity', accessor: 'entity', render: (row) => <span className="small font-medium">{row.entity}</span> },
    { header: isHindi ? 'समय-मुहर' : 'Timestamp', accessor: 'timestamp', render: (row) => <span className="small muted">{row.timestamp}</span> },
    { header: isHindi ? 'स्रोत आईपी' : 'Origin IP', accessor: 'ip', render: (row) => <span className="font-mono small">{row.ip}</span> },
    {
      header: isHindi ? 'ऑडिट स्थिति' : 'Audit Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    }
  ];

  return (
    <div className="csd-audit-logs-page">
      <PageHeader
        title={isHindi ? 'विभागीय ऑडिट लॉग (केवल पठनीय)' : 'Departmental Audit Logs (Read-Only)'}
        subtitle={isHindi ? 'प्रशासनिक कार्रवाइयों, मूल्य स्वीकृति अनुमोदन और कोटा प्राधिकरण का अपरिवर्तनीय इलेक्ट्रॉनिक रिकॉर्ड' : 'Immutable electronic trail of administrative actions, price sanction approvals, and quota authorizations'}
      />

      <FilterBar
        hasActiveFilters={moduleFilter !== 'All' || statusFilter !== 'All' || !!searchTerm}
        onReset={() => {
          setModuleFilter('All');
          setStatusFilter('All');
          setSearchTerm('');
        }}
      >
        <div className="flex-1 min-w-xs">
          <label className="form-label">{isHindi ? 'ऑडिट ट्रेल खोजें' : 'Search Audit Trail'}</label>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={isHindi ? 'उपयोगकर्ता, कार्रवाई या लक्षित इकाई से खोजें...' : 'Search by User, Action, or Target Entity...'}
            size="sm"
          />
        </div>

        <div className="w-48">
          <Select
            label={isHindi ? 'मॉड्यूल' : 'Module'}
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            options={[
              { value: 'All', label: isHindi ? 'सभी मॉड्यूल' : 'All Modules' },
              { value: 'Products', label: isHindi ? 'उत्पाद और मूल्य निर्धारण' : 'Products & Pricing' },
              { value: 'Demands', label: isHindi ? 'मांग और आवंटन' : 'Demands & Allocation' },
              { value: 'Orders', label: isHindi ? 'आदेश और इन्वेंट्री' : 'Orders & Inventory' },
              { value: 'Access', label: isHindi ? 'एक्सेस नियंत्रण' : 'Access Control' },
              { value: 'Authentication', label: isHindi ? 'प्रमाणीकरण' : 'Authentication' }
            ]}
          />
        </div>

        <div className="w-36">
          <Select
            label={isHindi ? 'स्थिति' : 'Status'}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'All', label: isHindi ? 'सभी स्थितियां' : 'All Status' },
              { value: 'Success', label: isHindi ? 'सफल' : 'Success' },
              { value: 'Failed', label: isHindi ? 'विफल' : 'Failed' }
            ]}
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
