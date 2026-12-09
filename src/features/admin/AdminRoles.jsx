import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { ROLES, ROLE_LABELS } from '../../permissions/roles';
import { ROLE_PERMISSIONS } from '../../permissions/permissions';
import { useTranslation } from '../../i18n/index.js';

export const AdminRoles = () => {
  const { isHindi } = useTranslation();
  const roleData = Object.entries(ROLE_LABELS).map(([key, label]) => {
    const perms = ROLE_PERMISSIONS[key] || [];
    return {
      key,
      label,
      permissionsCount: perms.length,
      samplePermissions: perms.slice(0, 4).join(', ') + (perms.length > 4 ? ` (+${perms.length - 4} ${isHindi ? 'और' : 'more'})` : ''),
      scope: key === ROLES.ADMIN
        ? (isHindi ? 'वैश्विक सिस्टम' : 'Global System')
        : key === ROLES.CSD_OFFICIAL
          ? (isHindi ? 'विभागीय / राष्ट्रीय' : 'Departmental / National')
          : key === ROLES.BENEFICIARY
            ? (isHindi ? 'स्व-सेवा' : 'Self-Service')
            : (isHindi ? 'इकाई प्रतिबंधित' : 'Entity Restricted')
    };
  });

  const columns = [
    { header: isHindi ? 'भूमिका पहचानकर्ता' : 'Role Identifier', accessor: 'key', render: (r) => <code>{r.key}</code> },
    { header: isHindi ? 'आधिकारिक पदनाम' : 'Official Designation', accessor: 'label', render: (r) => <strong>{r.label}</strong> },
    { header: isHindi ? 'दायरा' : 'Scope', accessor: 'scope' },
    {
      header: isHindi ? 'प्रदत्त अनुमतियाँ' : 'Granted Permissions',
      accessor: 'permissionsCount',
      render: (r) => <span className="badge-perm-count">{r.permissionsCount} {isHindi ? 'अनुमतियाँ' : 'permissions'}</span>
    },
    { header: isHindi ? 'अनुमति नमूने' : 'Permission Samples', accessor: 'samplePermissions', render: (r) => <span className="portal-subtext-muted fs-xs">{r.samplePermissions}</span> }
  ];

  return (
    <div className="admin-roles-page">
      <PageHeader
        title={isHindi ? 'एंटरप्राइज़ RBAC भूमिका परिभाषाएं' : 'Enterprise RBAC Role Definitions'}
        subtitle={isHindi ? '9 एएफडी भूमिकाओं में मानकीकृत अधिकार स्तर, शासन दायरे और अनुमति आवंटन' : 'Standardized authority levels, governance scopes, and permission allocations across the 9 AFD roles'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'भूमिकाएं' : 'Roles' }
        ]}
      />

      <Card>
        <DataTable columns={columns} data={roleData} />
      </Card>
    </div>
  );
};
