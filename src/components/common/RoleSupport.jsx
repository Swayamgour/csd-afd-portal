import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import PageHeader from './PageHeader.jsx';
import Card from './Card.jsx';
import DataTable from './DataTable.jsx';
import StatusBadge from './StatusBadge.jsx';
import Button from './Button.jsx';
import { useGetTicketsQuery } from '../../redux/api/ticketApi.js';
import { useTranslation } from '../../i18n/index.js';

const COPY = {
  dealer: {
    title: 'Dealership Inquiries & Grievances',
    titleHi: 'डीलरशिप पूछताछ एवं शिकायतें',
    subtitle: 'Manage customer delivery clarification requests and Depot notices',
    subtitleHi: 'ग्राहक डिलीवरी स्पष्टीकरण अनुरोध और डिपो सूचनाएं प्रबंधित करें',
  },
  depot: {
    title: 'Depot Operational Helpdesk & Inquiries',
    titleHi: 'डिपो परिचालन हेल्पडेस्क एवं पूछताछ',
    subtitle: 'Manage dealership inquiries and beneficiary supply order delay tickets',
    subtitleHi: 'डीलरशिप पूछताछ और लाभार्थी सप्लाई ऑर्डर विलंब टिकट प्रबंधित करें',
  },
  oem: {
    title: 'OEM Technical & Supply Support Desk',
    titleHi: 'OEM तकनीकी एवं आपूर्ति सहायता डेस्क',
    subtitle: 'Manage queries regarding homologation files, chassis allocation sync, and portal API integrations',
    subtitleHi: 'होमोलोगेशन फ़ाइलों, चेसिस आवंटन सिंक और पोर्टल API एकीकरण से संबंधित प्रश्न प्रबंधित करें',
  },
  urc: {
    title: 'URC Support Desk',
    titleHi: 'यूआरसी (URC) सहायता डेस्क',
    subtitle: 'Assistance and queries concerning unit canteen verification and beneficiary records',
    subtitleHi: 'यूनिट कैंटीन सत्यापन और लाभार्थी अभिलेखों से संबंधित सहायता एवं प्रश्न',
  },
};

export default function RoleSupport({ variant }) {
  const { t, isHindi } = useTranslation();
  const copy = COPY[variant] || COPY.dealer;
  const { data, isLoading, isFetching, refetch } = useGetTicketsQuery();

  const columns = [
    {
      header: isHindi ? 'टिकट संदर्भ' : 'Ticket Ref',
      accessor: 'ticketNo',
      render: (r) => <span className="font-semibold text-brand">{r.ticketNo || r._id}</span>,
    },
    { header: isHindi ? 'विषय' : 'Subject', accessor: 'subject', render: (r) => <span className="font-semibold">{r.subject}</span> },
    { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category' },
    { header: t('common.status'), accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    {
      header: isHindi ? 'समीक्षा' : 'Review',
      accessor: '_id',
      render: (r) => (
        <Link to={`/helpdesk/tickets/${r._id || r.id}`} className="btn sm out">
          {isHindi ? 'जांचें' : 'Inspect'}
        </Link>
      ),
    },
  ];

  const tickets = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];

  return (
    <div className={`${variant}-support-page`}>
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
        <DataTable columns={columns} data={tickets} loading={isLoading} />
      </Card>
    </div>
  );
}
