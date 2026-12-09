import React, { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { useGetNotificationsQuery, useBroadcastNotificationMutation } from '../../redux/api/notificationApi';
import { ROLE_LABELS } from '../../permissions/roles';
import { useTranslation } from '../../i18n/index.js';

export function CsdNotifications() {
  const { isHindi, locale } = useTranslation();
  const { data: notifData, isLoading: loading, isFetching, refetch } = useGetNotificationsQuery();
  const [broadcastNotification, { isLoading: isBroadcasting }] = useBroadcastNotificationMutation();

  const [showModal, setShowModal] = useState(false);
  const [newNotice, setNewNotice] = useState({
    title: '',
    message: '',
    type: 'DIRECTORATE',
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
      setNewNotice({ title: '', message: '', type: 'DIRECTORATE', targetRole: 'ALL' });
      setSentMsg(
        isHindi
          ? `निदेशालय सूचना सफलतापूर्वक ${newNotice.targetRole === 'ALL' ? 'सभी हितधारकों' : newNotice.targetRole} को प्रसारित की गई।`
          : `Directorate notification successfully broadcasted to ${
              newNotice.targetRole === 'ALL' ? 'all stakeholders' : newNotice.targetRole
            }.`
      );
      setTimeout(() => setSentMsg(''), 4000);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'सूचना प्रसारित करने में त्रुटि' : 'Error broadcasting notice'));
    }
  };

  return (
    <div className="csd-notifications-page">
      <PageHeader
        title={isHindi ? 'सीएसडी मुख्यालय सूचना केंद्र' : 'CSD Head Office Notification Center'}
        subtitle={isHindi ? 'परिचालन निर्देश, साइबर ट्रेजरी मिलान और नीतिगत संचार' : 'Operational directives, cyber treasury reconciliations, and policy communications'}
        breadcrumbs={[
          { label: isHindi ? 'सीएसडी मुख्यालय' : 'CSD HQ', href: '/csd/dashboard' },
          { label: isHindi ? 'सूचनाएं' : 'Notifications' },
        ]}
        actions={
          <div className="portal-flex-gap-sm">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {isHindi ? 'रीफ्रेश' : 'Refresh'}
            </Button>
            <Button onClick={() => setShowModal(true)}>
              {isHindi ? '+ निदेशालय परिपत्र सूचना जारी करें' : '+ Issue Directorate Circular Notice'}
            </Button>
          </div>
        }
      />

      {sentMsg && (
        <div className="alert alert-success mb-md">✓ {sentMsg}</div>
      )}

      <Card>
        <div className="csd-notif-list">
          {notifications.length === 0 ? (
            <p className="csd-notif-empty">
              {isHindi ? 'निदेशालय ट्रे में वर्तमान में कोई सूचना नहीं है।' : 'No current notifications in the directorate tray.'}
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id || n.id}
                className="csd-notif-item"
              >
                <div className="csd-notif-header">
                  <span className="badge csd-badge-notif">
                    {n.event || 'DIRECTORATE'}
                  </span>
                  <span className="csd-notif-date">
                    {n.createdAt ? new Date(n.createdAt).toLocaleString(locale) : (isHindi ? 'हालिया' : 'Recent')}
                  </span>
                </div>
                <p className="csd-notif-body">{n.body || n.message}</p>
              </div>
            ))
          )}
        </div>
      </Card>

      {showModal && (
        <Card className="mb-3 border-accent">
          <div className="card-header between mb-2">
            <div>
              <h3 className="card-title">{isHindi ? 'निदेशालय परामर्श बुलेटिन जारी करें' : 'Issue Directorate Advisory Bulletin'}</h3>
              <p className="micro muted">{isHindi ? 'डिपो, यूआरसी, ओईएम या सभी पोर्टल हितधारकों को आधिकारिक सूचनाएं प्रसारित करें' : 'Broadcast official notices to depots, URCs, OEMs, or all portal stakeholders'}</p>
            </div>
            <Button variant="ghost" size="sm" icon={X} onClick={() => setShowModal(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          </div>
          <form onSubmit={handleBroadcast} className="director-modal-form">
            <Input
              label={isHindi ? 'सूचना शीर्षक' : 'Notification Title'}
              placeholder={isHindi ? 'जैसे: वित्त वर्ष 2024-25 Q3 मांग आवंटन कोटा' : 'e.g. FY 2024-25 Q3 Demand Allocation Quotas'}
              value={newNotice.title}
              onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
              required
            />
            <Select
              label={isHindi ? 'लक्षित दर्शक' : 'Target Audience'}
              value={newNotice.targetRole}
              onChange={(e) => setNewNotice({ ...newNotice, targetRole: e.target.value })}
              options={[
                { value: 'ALL', label: isHindi ? 'सभी हितधारक (वैश्विक)' : 'All Stakeholders (Global)' },
                ...Object.entries(ROLE_LABELS).map(([k, v]) => ({ value: k, label: v })),
              ]}
            />
            <Select
              label={isHindi ? 'श्रेणी' : 'Category'}
              value={newNotice.type}
              onChange={(e) => setNewNotice({ ...newNotice, type: e.target.value })}
              options={[
                { value: 'DIRECTORATE', label: isHindi ? 'निदेशालय परामर्श' : 'Directorate Advisory' },
                { value: 'POLICY', label: isHindi ? 'नीति अपडेट' : 'Policy Update' },
                { value: 'PAYMENT', label: isHindi ? 'ट्रेजरी / भुगतान' : 'Treasury / Payment' },
                { value: 'DEPOT', label: isHindi ? 'डिपो निर्देश' : 'Depot Instruction' },
              ]}
            />
            <div className="form-field">
              <label className="form-label">{isHindi ? 'परिपत्र / संदेश सामग्री' : 'Circular / Message Content'}</label>
              <textarea
                rows={4}
                className="form-control"
                placeholder={isHindi ? 'प्रसारण के लिए संदेश विवरण दर्ज करें...' : 'Enter message details for broadcast...'}
                value={newNotice.message}
                onChange={(e) => setNewNotice({ ...newNotice, message: e.target.value })}
                required
              />
            </div>
            <div className="row gap-1 justify-end mt-2">
              <Button variant="outline" type="button" onClick={() => setShowModal(false)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
              <Button type="submit" loading={isBroadcasting}>{isHindi ? 'परिपत्र प्रकाशित करें' : 'Publish Circular'}</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

export default CsdNotifications;
