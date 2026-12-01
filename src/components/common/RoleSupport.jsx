import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import PageHeader from './PageHeader.jsx';
import Card from './Card.jsx';
import DataTable from './DataTable.jsx';
import StatusBadge from './StatusBadge.jsx';
import Button from './Button.jsx';
import { useGetTicketsQuery } from '../../redux/api/ticketApi.js';

/**
 * One helpdesk ticket list for the Dealer / Depot / OEM / URC portals.
 * Only the page copy differs per role - add a new role by adding an entry to COPY.
 */
const COPY = {
  dealer: {
    title: 'Dealership Inquiries & Grievances',
    subtitle: 'Manage customer delivery clarification requests and Depot notices',
  },
  depot: {
    title: 'Depot Operational Helpdesk & Inquiries',
    subtitle: 'Manage dealership inquiries and beneficiary supply order delay tickets',
  },
  oem: {
    title: 'OEM Technical & Supply Support Desk',
    subtitle: 'Manage queries regarding homologation files, chassis allocation sync, and portal API integrations',
  },
  urc: {
    title: 'URC Support Desk',
    subtitle: 'Assistance and queries concerning unit canteen verification and beneficiary records',
  },
};

const columns = [
  {
    header: 'Ticket Ref',
    accessor: 'ticketNo',
    render: (r) => <span className="font-semibold text-brand">{r.ticketNo || r._id}</span>,
  },
  { header: 'Subject', accessor: 'subject', render: (r) => <span className="font-semibold">{r.subject}</span> },
  { header: 'Category', accessor: 'category' },
  { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
  {
    header: 'Review',
    accessor: '_id',
    render: (r) => (
      <Link to={`/helpdesk/tickets/${r._id || r.id}`} className="btn sm out">
        Inspect
      </Link>
    ),
  },
];

export default function RoleSupport({ variant }) {
  const copy = COPY[variant] || COPY.dealer;
  const { data, isLoading, isFetching, refetch } = useGetTicketsQuery();

  const tickets = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];

  return (
    <div className={`${variant}-support-page`}>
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
        <DataTable columns={columns} data={tickets} loading={isLoading} />
      </Card>
    </div>
  );
}
