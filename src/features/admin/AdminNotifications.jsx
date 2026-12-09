import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import {
  useGetNotificationsQuery,
  useBroadcastNotificationMutation,
} from '../../redux/api/notificationApi';
import { ROLE_LABELS } from '../../permissions/roles';
import { useTranslation } from '../../i18n/index.js';

export const AdminNotifications = () => {
  const { isHindi, locale } = useTranslation();
  const { data: notifData, isLoading: loading, isFetching, refetch } = useGetNotificationsQuery();
  const [broadcastNotification, { isLoading: isBroadcasting }] = useBroadcastNotificationMutation();

  const [showModal, setShowModal] = useState(false);
  const [newNotice, setNewNotice] = useState({
    title: '',
    message: '',
    type: 'SYSTEM',
    targetRole: 'ALL',
  });
  const [sentMsg, setSentMsg] = useState('');

  const notifications = Array.isArray(notifData?.items)
    ? notifData.items
    : Array.isArray(notifData)
    ? notifData
    : [];

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      await broadcastNotification({
        title: newNotice.title,
        message: newNotice.message,
        targetRole: newNotice.targetRole,
        type: newNotice.type,
      }).unwrap();

      setShowModal(false);
      setNewNotice({ title: '', message: '', type: 'SYSTEM', targetRole: 'ALL' });
      setSentMsg(
        isHindi
          ? `सिस्टम सूचना ${newNotice.targetRole === 'ALL' ? 'सभी उपयोगकर्ताओं' : newNotice.targetRole} को प्रसारित की गई।`
          : `System notification broadcasted to ${
              newNotice.targetRole === 'ALL' ? 'all users' : newNotice.targetRole
            }.`
      );
      setTimeout(() => setSentMsg(''), 4000);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'सूचना प्रसारित करने में त्रुटि' : 'Error broadcasting notice'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'इवेंट / प्रकार' : 'Event / Type',
      accessor: 'event',
      render: (n) => <span className="badge-perm-count">{n.event || 'SYSTEM'}</span>,
    },
    {
      header: isHindi ? 'संदेश सामग्री' : 'Message Content',
      accessor: 'body',
      render: (n) => <span className="fs-sm">{n.body || n.message}</span>,
    },
    {
      header: isHindi ? 'चैनल' : 'Channel',
      accessor: 'channel',
      render: (n) => <span className="badge-role-tag">{n.channel || 'IN_APP'}</span>,
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (n) => <span>{n.status || 'SENT'}</span>,
    },
    {
      header: isHindi ? 'निर्मित दिनांक' : 'Created At',
      accessor: 'createdAt',
      render: (n) => (n.createdAt ? new Date(n.createdAt).toLocaleString(locale) : (isHindi ? 'हालिया' : 'Recent')),
    },
  ];

  return (
    <div className="admin-notifications-page">
      <PageHeader
        title={isHindi ? 'सिस्टम सूचनाएं एवं प्रसारण प्रेषण' : 'System Notifications & Broadcast Dispatch'}
        subtitle={isHindi ? 'वैश्विक बुलेटिन, महत्वपूर्ण सिस्टम रखरखाव सूचनाएं और भूमिका प्रसारण प्रबंधित करें' : 'Manage global bulletins, critical system maintenance notices, and role broadcasts'}
        breadcrumbs={[
          { label: isHindi ? 'एडमिन' : 'Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'सूचनाएं' : 'Notifications' },
        ]}
        actions={
          <div className="flex-gap-sm">
            <Button onClick={() => setShowModal(true)}>{isHindi ? '+ वैश्विक बुलेटिन भेजें' : '+ Dispatch Global Bulletin'}</Button>
          </div>
        }
      />

      {sentMsg && (
        <div className="alert alert-success mb-lg">✓ {sentMsg}</div>
      )}

      {/* Broadcast Notification Inline Form Card */}
      {showModal && (
        <Card
          className="mb-4 border-accent"
          title={isHindi ? 'सिस्टम सूचना भेजें' : 'Dispatch System Notification'}
          subtitle={isHindi ? 'पोर्टल भूमिकाओं में आधिकारिक अलर्ट प्रसारित करें' : 'Broadcast official alert across portal roles'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setShowModal(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          }
        >
          <form onSubmit={handleBroadcast} className="space-y-4">
            <Input
              label={isHindi ? 'सूचना शीर्षक' : 'Notice Title'}
              placeholder={isHindi ? 'जैसे: निर्धारित रखरखाव सूचना' : 'e.g. Scheduled Maintenance Notice'}
              value={newNotice.title}
              onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
              required
            />
            <Select
              label={isHindi ? 'लक्षित भूमिका' : 'Target Role'}
              value={newNotice.targetRole}
              onChange={(e) => setNewNotice({ ...newNotice, targetRole: e.target.value })}
              options={[
                { value: 'ALL', label: isHindi ? 'सभी भूमिकाएं (वैश्विक)' : 'All Roles (Global)' },
                ...Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v })),
              ]}
            />
            <div className="form-field">
              <label className="form-label">{isHindi ? 'संदेश सामग्री' : 'Message Content'}</label>
              <textarea
                rows={4}
                className="form-control"
                placeholder={isHindi ? 'सिस्टम घोषणा दर्ज करें...' : 'Enter system announcement...'}
                value={newNotice.message}
                onChange={(e) => setNewNotice({ ...newNotice, message: e.target.value })}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" type="button" onClick={() => setShowModal(false)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
              <Button type="submit" loading={isBroadcasting}>{isHindi ? 'प्रसारित करें' : 'Broadcast'}</Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <DataTable
          columns={columns}
          data={notifications}
          loading={loading}
          emptyMessage={isHindi ? 'कोई प्रसारण सूचना दर्ज नहीं है।' : 'No broadcast notifications logged.'}
        />
      </Card>
    </div>
  );
};

export default AdminNotifications;
