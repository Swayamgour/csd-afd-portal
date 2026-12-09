import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from './PageHeader.jsx';
import Card from './Card.jsx';
import Button from './Button.jsx';
import { useGetNotificationsQuery } from '../../redux/api/notificationApi.js';
import { useTranslation } from '../../i18n/index.js';

const COPY = {
  dealer: {
    title: 'Dealership Notifications',
    titleHi: 'डीलरशिप सूचनाएं',
    subtitle: 'Verification requests, supply order dispatches, and delivery reminders',
    subtitleHi: 'सत्यापन अनुरोध, सप्लाई ऑर्डर प्रेषण और डिलीवरी अनुस्मारक',
    empty: 'No notifications in your dealership feed.',
    emptyHi: 'आपके डीलरशिप फ़ीड में कोई सूचना नहीं है।',
  },
  depot: {
    title: 'Regional Depot Notifications',
    titleHi: 'क्षेत्रीय डिपो सूचनाएं',
    subtitle: 'Operational notices from CSD Head Office and payment alerts',
    subtitleHi: 'सीएसडी मुख्यालय से परिचालन सूचनाएं और भुगतान अलर्ट',
    empty: 'No notifications in your depot feed.',
    emptyHi: 'आपके डिपो फ़ीड में कोई सूचना नहीं है।',
  },
  oem: {
    title: 'OEM Institutional Notifications',
    titleHi: 'OEM संस्थागत सूचनाएं',
    subtitle: 'Defence rate contracts, quarterly allocation updates, and factory dispatch alerts',
    subtitleHi: 'रक्षा दर अनुबंध, त्रैमासिक आवंटन अपडेट और फ़ैक्टरी प्रेषण अलर्ट',
    empty: 'No notifications in your OEM portal feed.',
    emptyHi: 'आपके OEM पोर्टल फ़ीड में कोई सूचना नहीं है।',
  },
  urc: {
    title: 'Unit Run Canteen Alerts & Notices',
    titleHi: 'यूनिट रन कैंटीन (URC) अलर्ट एवं सूचनाएं',
    subtitle: 'Verification circulars, card limits, and delivery clearance notices',
    subtitleHi: 'सत्यापन परिपत्र, कार्ड सीमा और डिलीवरी निकासी सूचनाएं',
    empty: 'No notifications in your URC feed.',
    emptyHi: 'आपके यूआरसी फ़ीड में कोई सूचना नहीं है।',
  },
};

export default function RoleNotifications({ variant }) {
  const { t, locale, isHindi } = useTranslation();
  const copy = COPY[variant] || COPY.dealer;
  const { data, isFetching, refetch } = useGetNotificationsQuery();

  const notifs = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];

  return (
    <div className={`${variant}-notifications-page`}>
      <PageHeader
        title={isHindi ? copy.titleHi : copy.title}
        subtitle={isHindi ? copy.subtitleHi : copy.subtitle}
        actions={
          <Button variant="outline" size="sm" icon={RefreshCw} loading={isFetching} onClick={() => refetch()}>
            {t('common.refresh')}
          </Button>
        }
      />

      <Card>
        <div className="notif-feed">
          {notifs.length === 0 ? (
            <p className="muted small p-3 text-center">{isHindi ? copy.emptyHi : copy.empty}</p>
          ) : (
            notifs.map((n) => (
              <div key={n._id || n.id} className="panel p-3 mb-2 bg-white">
                <span className="notif-type-tag mb-1 inline-block">{n.event || (isHindi ? 'सूचना' : 'NOTICE')}</span>
                <p className="small mb-0">{n.body || n.message}</p>
                <span className="micro muted mt-1 block">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString(locale) : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
