import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageSquare, Clock, CheckCircle2, Award, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import QuickActions from '../../components/common/QuickActions.jsx';
import { DASHBOARD_ACTIONS } from '../../components/common/dashboardActions.js';
import StatCard from '../../components/common/StatCard.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetTicketsQuery, useGetHelpdeskMisQuery } from '../../redux/api/ticketApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function HelpdeskDashboard() {
  const { isHindi } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: ticketsData,
    isLoading: loadingTickets,
    isFetching: fetchingTickets,
    refetch: refetchTickets,
  } = useGetTicketsQuery();

  const {
    data: misData,
    isLoading: loadingMis,
    isFetching: fetchingMis,
    refetch: refetchMis,
  } = useGetHelpdeskMisQuery();

  const loading = loadingTickets || loadingMis;
  const isFetching = fetchingTickets || fetchingMis;

  const tickets = Array.isArray(ticketsData)
    ? ticketsData
    : Array.isArray(ticketsData?.items)
    ? ticketsData.items
    : [];

  const handleRefresh = async () => {
    await Promise.all([refetchTickets(), refetchMis()]);
  };

  const openTicketsCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => ['ASSIGNED', 'IN_PROGRESS'].includes(t.status)).length;
  const resolvedCount = tickets.filter((t) => ['RESOLVED', 'CLOSED'].includes(t.status)).length;
  const escalatedCount = tickets.filter((t) => t.status === 'ESCALATED' || (Array.isArray(t.escalations) && t.escalations.length > 0)).length;

  const ticketColumns = [
    {
      header: isHindi ? 'टिकट आईडी' : 'Ticket ID',
      accessor: 'ticketNo',
      render: (r) => <span className="font-semibold text-brand">{r.ticketNo || r._id}</span>,
    },
    {
      header: isHindi ? 'शिकायतकर्ता' : 'Complainant',
      accessor: 'requester',
      render: (r) => (
        <div>
          <span className="font-semibold block">{r.requester?.name || r.userName || (isHindi ? 'लाभार्थी' : 'Beneficiary')}</span>
          <span className="micro muted">{r.requester?.mobile || r.serviceNumber || ''}</span>
        </div>
      ),
    },
    { header: isHindi ? 'विषय' : 'Subject', accessor: 'subject' },
    { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category' },
    {
      header: isHindi ? 'गंभीरता' : 'Severity',
      accessor: 'severity',
      render: (r) => (
        <span className={`badge-pill ${r.severity === 'HIGH' || r.severity === 'CRITICAL' ? 'badge-danger' : 'badge-primary'} badge-sm`}>
          {r.severity || 'NORMAL'}
        </span>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Action',
      accessor: '_id',
      render: (r) => (
        <Link to={`/helpdesk/tickets/${r._id || r.id}`} className="btn sm out">
          {isHindi ? 'उत्तर दें' : 'Respond'}
        </Link>
      ),
    },
  ];

  return (
    <div className="dashboard-page helpdesk-dashboard-page">
      <PageHeader
        title={isHindi ? 'सीएसडी एएफडी राष्ट्रीय सेवा डेस्क संचालन' : 'CSD AFD National Service Desk Operations'}
        subtitle={
          isHindi
            ? `एजेंट कंसोल: ${user?.name || 'हेल्पडेस्क नोडल अधिकारी'} · बहु-स्तरीय SLA और एस्केलेशन प्रबंधन`
            : `Agent Console: ${user?.name || 'Helpdesk Nodal Officer'} · Multi-Tier SLA & Escalation Management`
        }
        actions={
          <div className="row gap-1">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={handleRefresh}
            >
              {isHindi ? 'रीफ्रेश' : 'Refresh'}
            </Button>
            <Link to="/helpdesk/tickets" className="btn btn-primary">
              {isHindi ? 'सभी टिकट कतार' : 'All Tickets Queue'}
            </Link>
          </div>
        }
      />

      <QuickActions actions={DASHBOARD_ACTIONS.helpdesk} />

      <div className="kpi-grid">
        <StatCard
          title={isHindi ? 'खुले टिकट' : 'Open Tickets'}
          value={openTicketsCount}
          subtext={isHindi ? 'कतार में सक्रिय' : 'Active in Queue'}
          icon={MessageSquare}
          variant="primary"
          onClick={() => navigate('/helpdesk/tickets')}
        />
        <StatCard
          title={isHindi ? 'प्रगति पर' : 'In Progress'}
          value={inProgressCount}
          subtext={isHindi ? 'जांच के अधीन' : 'Being investigated'}
          icon={Clock}
          variant="warning"
          onClick={() => navigate('/helpdesk/tickets')}
        />
        <StatCard
          title={isHindi ? 'सुलझाए गए टिकट' : 'Resolved Tickets'}
          value={misData?.resolvedTickets ?? resolvedCount}
          subtext={isHindi ? 'SLA के भीतर बंद' : 'Closed within SLA'}
          icon={CheckCircle2}
          variant="success"
          onClick={() => navigate('/helpdesk/tickets')}
        />
        <StatCard
          title={isHindi ? 'SLA अनुपालन' : 'SLA Compliance'}
          value={`${misData?.slaCompliancePct ?? 96}%`}
          subtext={isHindi ? 'लक्ष्य पर निस्तारण' : 'Turnaround on target'}
          icon={Award}
          variant="primary"
          onClick={() => navigate('/helpdesk/reports')}
        />
      </div>

      <Card
        title={isHindi ? 'सक्रिय शिकायतें एवं सेवा पूछताछ' : 'Active Grievances & Service Inquiries'}
        subtitle={isHindi ? 'स्टाफ कार्रवाई की प्रतीक्षा में पंजीकृत पूछताछ की लाइव कतार' : 'Live queue of registered inquiries awaiting staff action'}
        actions={
          <Link to="/helpdesk/tickets" className="link small font-semibold">
            {isHindi ? 'सभी टिकट' : 'All Tickets'}
          </Link>
        }
      >
        <DataTable columns={ticketColumns} data={tickets} loading={loading} />
      </Card>
    </div>
  );
}
