import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from './PageHeader.jsx';
import Card from './Card.jsx';
import Button from './Button.jsx';
import { useGetNotificationsQuery } from '../../redux/api/notificationApi.js';

/**
 * One notifications feed for the Dealer / Depot / OEM / URC portals.
 * Only the page copy differs per role - add a new role by adding an entry to COPY.
 */
const COPY = {
  dealer: {
    title: 'Dealership Notifications',
    subtitle: 'Verification requests, supply order dispatches, and delivery reminders',
    empty: 'No notifications in your dealership feed.',
  },
  depot: {
    title: 'Regional Depot Notifications',
    subtitle: 'Operational notices from CSD Head Office and payment alerts',
    empty: 'No notifications in your depot feed.',
  },
  oem: {
    title: 'OEM Institutional Notifications',
    subtitle: 'Defence rate contracts, quarterly allocation updates, and factory dispatch alerts',
    empty: 'No notifications in your OEM portal feed.',
  },
  urc: {
    title: 'Unit Run Canteen Alerts & Notices',
    subtitle: 'Verification circulars, card limits, and delivery clearance notices',
    empty: 'No notifications in your URC feed.',
  },
};

export default function RoleNotifications({ variant }) {
  const copy = COPY[variant] || COPY.dealer;
  const { data, isFetching, refetch } = useGetNotificationsQuery();

  const notifs = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];

  return (
    <div className={`${variant}-notifications-page`}>
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle}
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} loading={isFetching} onClick={() => refetch()}>
            Refresh
          </Button>
        }
      />

      <Card>
        <div className="notif-feed">
          {notifs.length === 0 ? (
            <p className="muted small p-3 text-center">{copy.empty}</p>
          ) : (
            notifs.map((n) => (
              <div key={n._id || n.id} className="panel p-3 mb-2 bg-white">
                <span className="notif-type-tag mb-1 inline-block">{n.event || 'NOTICE'}</span>
                <p className="small mb-0">{n.body || n.message}</p>
                <span className="micro muted mt-1 block">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
