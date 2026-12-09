import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, CheckCircle2, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import FilterBar from '../../components/common/FilterBar.jsx';
import Select from '../../components/common/Select.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import Input from '../../components/common/Input.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useGetUsersQuery, useCreateUserMutation, useUpdateUserStatusMutation } from '../../redux/api/adminApi.js';
import { ROLE_LABELS, ROLES } from '../../permissions/roles.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdUsers() {
  const { isHindi } = useTranslation();
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const navigate = useNavigate();
  const [toast, setToast] = useState('');

  const queryParams = useMemo(() => ({
    ...(roleFilter !== 'All' ? { role: roleFilter } : {}),
    ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
    ...(debouncedSearch ? { q: debouncedSearch } : {}),
  }), [roleFilter, statusFilter, debouncedSearch]);

  const { data: rawUsers = [], isLoading: loading, refetch: refetchUsers } = useGetUsersQuery(queryParams);
  const [createUser] = useCreateUserMutation();
  const [updateUserStatus] = useUpdateUserStatusMutation();

  const [newUserData, setNewUserData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    role: ROLES.DEPOT,
    designation: '',
    department: ''
  });

  const rawList = Array.isArray(rawUsers) ? rawUsers : (Array.isArray(rawUsers?.items) ? rawUsers.items : []);
  const users = rawList.map((u, idx) => ({
    id: u._id || u.id || `usr-${idx}`,
    name: u.name || 'Official User',
    username: u.username || u.email || 'N/A',
    email: u.email || 'N/A',
    phone: u.mobile || u.phone || 'N/A',
    role: u.role || ROLES.DEPOT,
    depot: u.depotId?.name || (typeof u.depotId === 'string' ? u.depotId : 'National Depot HQ'),
    status: u.status === 'ACTIVE' || u.status === 'Active' ? 'Active' : 'Inactive',
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : '2024-01-01',
  }));

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await createUser({
        name: newUserData.name,
        email: newUserData.email,
        mobile: newUserData.phone.replace(/[^0-9]/g, '').slice(-10),
        role: newUserData.role,
      }).unwrap();
      setCreateModalOpen(false);
      setToast(isHindi ? 'नया पोर्टल उपयोगकर्ता बनाया गया और साख भेजी गई।' : 'New portal user created and credentials dispatched.');
      setNewUserData({ name: '', username: '', email: '', phone: '', role: ROLES.DEPOT, designation: '', department: '' });
      refetchUsers();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता बनाने में विफल' : 'Failed to create user'));
    }
  };

  const toggleUserStatus = async (user) => {
    try {
      const nextStatus = user.status === 'Active' ? 'INACTIVE' : 'ACTIVE';
      await updateUserStatus({ id: user.id, status: nextStatus }).unwrap();
      setToast(isHindi ? `उपयोगकर्ता ${user.name} की स्थिति अपडेट हो गई।` : `User ${user.name} status updated.`);
      refetchUsers();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता स्थिति अपडेट करने में विफल' : 'Failed to update user status'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'उपयोगकर्ता आईडी' : 'User ID',
      accessor: 'id',
      render: (row) => <span className="font-semibold text-brand">{row.id}</span>
    },
    {
      header: isHindi ? 'नाम व पदनाम' : 'Name & Designation',
      accessor: 'name',
      render: (row) => (
        <div>
          <span className="font-semibold block">{row.name}</span>
          <span className="micro muted">{row.designation || row.rank || (isHindi ? 'अधिकारी' : 'Officer')}</span>
        </div>
      )
    },
    {
      header: isHindi ? 'भूमिका अधिकार' : 'Role Authority',
      accessor: 'role',
      render: (row) => (
        <span className="badge-pill badge-primary badge-sm">
          {ROLE_LABELS[row.role] || row.role}
        </span>
      )
    },
    { header: isHindi ? 'ईमेल / संपर्क' : 'Email / Contact', accessor: 'email', render: (row) => <span className="small">{row.email}</span> },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: 'id',
      render: (row) => (
        <div className="row gap-1">
          <button
            type="button"
            className="btn sm out"
            onClick={() => navigate(`/csd/users/${row.id}`, { state: { row } })}
          >
            {isHindi ? 'विवरण' : 'Details'}
          </button>
          <button
            type="button"
            className={`btn sm ${row.status === 'Active' ? 'ghost text-danger' : 'out text-green'}`}
            onClick={() => toggleUserStatus(row)}
          >
            {row.status === 'Active' ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="csd-users-page">
      <PageHeader
        title={isHindi ? 'एंटरप्राइज़ उपयोगकर्ता प्रबंधन' : 'Enterprise User Management'}
        subtitle={isHindi ? 'सीएसडी AFD पारिस्थितिकी तंत्र में आधिकारिक भूमिकाएं, सुरक्षा मंजूरी और परिचालन पहुंच प्रबंधित करें।' : 'Manage official roles, security clearances, and operational access across the CSD AFD ecosystem.'}
        actions={
          <Button
            variant="primary"
            icon={PlusCircle}
            onClick={() => setCreateModalOpen(true)}
          >
            {isHindi ? 'आधिकारिक उपयोगकर्ता बनाएं' : 'Create Official User'}
          </Button>
        }
      />

      {toast && (
        <div className="alert-banner success mb-2 small" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <FilterBar
        hasActiveFilters={roleFilter !== 'All' || statusFilter !== 'All' || !!searchTerm}
        onReset={() => {
          setRoleFilter('All');
          setStatusFilter('All');
          setSearchTerm('');
        }}
      >
        <div className="flex-1 min-w-xs">
          <label className="form-label">{isHindi ? 'उपयोगकर्ता खोजें' : 'Search Users'}</label>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={isHindi ? 'नाम, ईमेल या उपयोगकर्ता आईडी से खोजें...' : 'Search by name, email, or user ID...'}
            size="sm"
          />
        </div>

        <div className="w-48">
          <Select
            label={isHindi ? 'भूमिका के अनुसार फ़िल्टर करें' : 'Filter by Role'}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'All', label: isHindi ? 'सभी भूमिकाएं' : 'All Roles' },
              ...Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v }))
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
              { value: 'Active', label: isHindi ? 'सक्रिय' : 'Active' },
              { value: 'Deactivated', label: isHindi ? 'निष्क्रिय' : 'Deactivated' }
            ]}
          />
        </div>
      </FilterBar>

      <Card>
        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          emptyTitle={isHindi ? 'कोई उपयोगकर्ता नहीं मिला' : 'No users found'}
          emptyText={isHindi ? 'वर्तमान फ़िल्टर मानदंड से कोई उपयोगकर्ता खाता मेल नहीं खाता।' : 'No user accounts match the current filter criteria.'}
        />
      </Card>

      {/* Create User Card */}
      {createModalOpen && (
        <Card className="mb-3 border-accent">
          <div className="card-header between mb-2">
            <div>
              <h3 className="card-title">{isHindi ? 'नया आधिकारिक उपयोगकर्ता बनाएं' : 'Provision New Official User'}</h3>
              <p className="micro muted">{isHindi ? 'विभागीय अधिकारी, डिपो प्रबंधक या URC अधिकारी को पोर्टल अधिकार सौंपें' : 'Assign portal authority to Departmental Official, Depot Manager, or URC Officer'}</p>
            </div>
            <Button variant="ghost" size="sm" icon={X} onClick={() => setCreateModalOpen(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          </div>
          <form onSubmit={handleCreateUser} className="create-user-form">
            <Input
              id="newUserName"
              label={isHindi ? 'पूरा नाम' : 'Full Name'}
              placeholder={isHindi ? 'उदा. लेफ्टिनेंट कर्नल आर. के. सिंह' : 'e.g. Lt. Col. R. K. Singh'}
              value={newUserData.name}
              onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
              required
              className="mb-2"
            />

            <Select
              label={isHindi ? 'पोर्टल भूमिका' : 'Portal Role'}
              value={newUserData.role}
              onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
              options={Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
              required
              className="mb-2"
            />

            <div className="row gap-1 mb-2">
              <div className="flex-1">
                <Input
                  id="newUserEmail"
                  label={isHindi ? 'आधिकारिक ईमेल' : 'Official Email'}
                  placeholder="officer@gov.in"
                  value={newUserData.email}
                  onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                  required
                />
              </div>
              <div className="flex-1">
                <Input
                  id="newUserPhone"
                  label={isHindi ? 'मोबाइल नंबर' : 'Mobile Number'}
                  placeholder="+91 98765 00000"
                  value={newUserData.phone}
                  onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
                  required
                />
              </div>
            </div>

            <Input
              id="newUserDesig"
              label={isHindi ? 'पदनाम / शाखा' : 'Designation / Branch'}
              placeholder={isHindi ? 'उदा. क्षेत्रीय डिपो प्रबंधक / लेखा डेस्क' : 'e.g. Regional Depot Manager / Accounts Desk'}
              value={newUserData.designation}
              onChange={(e) => setNewUserData({ ...newUserData, designation: e.target.value })}
              className="mb-3"
            />

            <div className="row gap-1 justify-end">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary">
                {isHindi ? 'उपयोगकर्ता बनाएं' : 'Provision User'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
