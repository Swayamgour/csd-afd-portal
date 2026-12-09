import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { FilterBar } from '../../components/common/FilterBar';
import { Button } from '../../components/common/Button';
import { useGetTicketsQuery } from '../../redux/api/ticketApi';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskTickets = ({ filterPreset = 'all' }) => {
  const { isHindi } = useTranslation();
  const queryParams = {};
  if (filterPreset === 'escalated') queryParams.status = 'ESCALATED';

  const { data: ticketsData, isLoading: loading, isFetching, refetch } = useGetTicketsQuery(queryParams);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const tickets = Array.isArray(ticketsData)
    ? ticketsData
    : Array.isArray(ticketsData?.items)
    ? ticketsData.items
    : [];

  const filteredTickets = tickets.filter((t) => {
    const id = t.ticketNo || t._id || '';
    const subj = t.subject || '';
    const citizen = t.requester?.name || t.userName || '';
    const matchesSearch =
      !search ||
      id.toLowerCase().includes(search.toLowerCase()) ||
      subj.toLowerCase().includes(search.toLowerCase()) ||
      citizen.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || t.severity === priorityFilter || t.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const columns = [
    {
      header: isHindi ? 'टिकट आईडी' : 'Ticket ID',
      accessor: 'ticketNo',
      render: (t) => (
        <Link to={`/helpdesk/tickets/${t._id || t.id}`} className="helpdesk-ticket-link">
          {t.ticketNo || t._id}
        </Link>
      ),
    },
    {
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'requester',
      render: (t) => (
        <div>
          <div className="helpdesk-user-name">{t.requester?.name || t.userName || (isHindi ? 'लाभार्थी' : 'Beneficiary')}</div>
          <div className="helpdesk-user-subtext">{t.requester?.mobile || t.serviceNumber || (isHindi ? 'आवेदक' : 'Applicant')}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'विषय एवं श्रेणी' : 'Subject & Category',
      accessor: 'subject',
      render: (t) => (
        <div>
          <div className="helpdesk-subject-title">{t.subject}</div>
          <span className="badge helpdesk-category-badge">
            {t.category}
          </span>
        </div>
      ),
    },
    {
      header: isHindi ? 'गंभीरता' : 'Severity',
      accessor: 'severity',
      render: (t) => (
        <span className={`badge-pill ${t.severity === 'HIGH' || t.severity === 'CRITICAL' ? 'badge-danger' : 'badge-primary'} badge-sm`}>
          {t.severity || 'NORMAL'}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: '_id',
      render: (t) => (
        <Link to={`/helpdesk/tickets/${t._id || t.id}`}>
          <Button variant="outline" size="sm">{isHindi ? 'जांच करें' : 'Triage'}</Button>
        </Link>
      ),
    },
  ];

  const pageTitle =
    filterPreset === 'my'
      ? (isHindi ? 'मेरी आवंटित शिकायतें' : 'My Assigned Incidents')
      : filterPreset === 'unassigned'
      ? (isHindi ? 'अनावंटित टिकट प्राप्त' : 'Unassigned Ticket Intake')
      : filterPreset === 'escalated'
      ? (isHindi ? 'एस्केलेटेड शिकायतें (L2-L4)' : 'Escalated Incidents (L2-L4)')
      : (isHindi ? 'हेल्पडेस्क मास्टर शिकायत कतार' : 'Helpdesk Master Incident Queue');

  return (
    <div className="helpdesk-tickets-page">
      <PageHeader
        title={pageTitle}
        subtitle={isHindi ? 'नागरिक शिकायत निवारण, SLA ट्रैकिंग और एस्केलेशन प्रबंधन' : 'Citizen grievance redressal, SLA tracking, and escalation management'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'टिकट' : 'Tickets' },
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
            <Link to="/helpdesk/knowledge-base">
              <Button variant="secondary" size="sm">{isHindi ? 'ज्ञान आधार (KB)' : 'Knowledge Base'}</Button>
            </Link>
          </div>
        }
      />

      <Card>
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={isHindi ? 'टिकट आईडी, नागरिक, विषय से खोजें...' : 'Search by Ticket ID, citizen, subject...'}
          filters={[
            {
              name: 'status',
              label: isHindi ? 'स्थिति' : 'Status',
              value: statusFilter,
              onChange: (e) => setStatusFilter(e.target.value),
              options: [
                { value: 'ALL', label: isHindi ? 'सभी स्थितियां' : 'All Statuses' },
                { value: 'OPEN', label: isHindi ? 'खुला (Open)' : 'Open' },
                { value: 'IN_PROGRESS', label: isHindi ? 'प्रगति पर (In Progress)' : 'In Progress' },
                { value: 'ESCALATED', label: isHindi ? 'एस्केलेटेड (Escalated)' : 'Escalated' },
                { value: 'RESOLVED', label: isHindi ? 'सुलझाया गया (Resolved)' : 'Resolved' },
                { value: 'CLOSED', label: isHindi ? 'बंद (Closed)' : 'Closed' },
              ],
            },
            {
              name: 'priority',
              label: isHindi ? 'प्राथमिकता' : 'Priority',
              value: priorityFilter,
              onChange: (e) => setPriorityFilter(e.target.value),
              options: [
                { value: 'ALL', label: isHindi ? 'सभी प्राथमिकताएं' : 'All Priorities' },
                { value: 'CRITICAL', label: isHindi ? 'गंभीर (Critical)' : 'Critical' },
                { value: 'HIGH', label: isHindi ? 'उच्च (High)' : 'High' },
                { value: 'MEDIUM', label: isHindi ? 'मध्यम (Medium)' : 'Medium' },
                { value: 'LOW', label: isHindi ? 'कम (Low)' : 'Low' },
              ],
            },
          ]}
        />

        <DataTable
          columns={columns}
          data={filteredTickets}
          loading={loading}
          emptyMessage={isHindi ? 'चयनित मानदंडों से मेल खाने वाला कोई शिकायत टिकट नहीं मिला।' : 'No incident tickets matching the selected criteria.'}
        />
      </Card>
    </div>
  );
};

export default HelpdeskTickets;
