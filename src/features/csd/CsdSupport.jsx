import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { HelpCircle, Search, RefreshCw, Eye } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatDate } from '../../utils/formatters.js';
import { useGetTicketsQuery } from '../../redux/api/ticketApi.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdSupport() {
  const { isHindi } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (severityFilter) p.severity = severityFilter;
    if (searchTerm) p.q = searchTerm;
    return p;
  }, [statusFilter, severityFilter, searchTerm]);

  const { data: tickets = [], isLoading, isFetching, refetch } = useGetTicketsQuery(queryParams);

  // Dynamic KPI Stats based on real database records
  const kpiStats = useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t) => t.status === 'OPEN').length;
    const inProgress = tickets.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'ASSIGNED').length;
    const resolved = tickets.filter((t) => t.status === 'RESOLVED').length;
    const closed = tickets.filter((t) => t.status === 'CLOSED').length;
    const breached = tickets.filter((t) => t.sla?.resolutionBreached).length;

    return [
      { title: isHindi ? 'खुले टिकट' : 'Open Tickets', value: open, subtitle: isHindi ? 'अनावंटित / नया' : 'Unassigned / New' },
      { title: isHindi ? 'प्रगति पर / आवंटित' : 'In Progress / Assigned', value: inProgress, subtitle: isHindi ? 'जांच के अधीन' : 'Being Investigated' },
      { title: isHindi ? 'सुलझाए गए और बंद' : 'Resolved & Closed', value: resolved + closed, subtitle: isHindi ? `${total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0}% समाधान दर` : `${total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0}% Resolution Rate` },
      { title: isHindi ? 'SLA उल्लंघन' : 'SLA Breached', value: breached, subtitle: breached > 0 ? (isHindi ? 'अति आवश्यक ध्यान' : 'Critical Attention') : (isHindi ? 'अनुपालन में' : 'Compliant') },
    ];
  }, [tickets, isHindi]);

  const columns = [
    {
      header: isHindi ? 'टिकट सं.' : 'Ticket No',
      accessor: 'ticketNo',
      render: (row) => <span className="font-mono font-bold text-brand">{row.ticketNo}</span>,
    },
    {
      header: isHindi ? 'शिकायतकर्ता / अनुरोधकर्ता' : 'Complainant / Requester',
      accessor: 'requester',
      render: (row) => (
        <div>
          <div className="font-semibold text-xs text-ink">{row.requester?.name || (isHindi ? 'अधिकृत लाभार्थी' : 'Authorized Beneficiary')}</div>
          <div className="text-tiny text-muted font-mono">{row.requester?.mobile || row.requester?.email || row.requester?.userType}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'विषय एवं श्रेणी' : 'Subject & Category',
      accessor: 'subject',
      render: (row) => (
        <div>
          <div className="font-medium text-xs text-slate-800 line-clamp-1">{row.subject}</div>
          <span className="badge-pill badge-outline badge-sm text-tiny uppercase font-mono">{row.category}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'गंभीरता' : 'Severity',
      accessor: 'severity',
      render: (row) => {
        const v = row.severity || 'MEDIUM';
        return <Badge variant={v === 'CRITICAL' ? 'danger' : v === 'HIGH' ? 'warning' : 'neutral'}>{v}</Badge>;
      },
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => {
        const s = row.status;
        return (
          <Badge variant={s === 'RESOLVED' || s === 'CLOSED' ? 'success' : s === 'IN_PROGRESS' || s === 'ASSIGNED' ? 'brand' : 'warning'}>
            {s}
          </Badge>
        );
      },
    },
    {
      header: isHindi ? 'आवंटित अधिकारी' : 'Assigned To',
      accessor: 'assignedTo',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.assignedTo?.name || row.assignedGroup || (isHindi ? 'अनावंटित कतार' : 'Unassigned Queue')}
        </span>
      ),
    },
    {
      header: isHindi ? 'दर्ज दिनांक' : 'Logged Date',
      accessor: 'createdAt',
      render: (row) => <span className="text-xs text-muted font-mono">{formatDate(row.createdAt)}</span>,
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`/csd/support/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title={isHindi ? 'टिकट विवरण देखें' : 'Inspect Ticket Details'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="csd-support-page space-y-6">
      <PageHeader
        title={isHindi ? 'हेल्पडेस्क एवं शिकायत निदेशालय निगरानी' : 'Helpdesk & Grievance Directorate Oversight'}
        subtitle={isHindi ? 'लाइव बहु-स्तरीय सेवा डेस्क निगरानी, SLA अनुपालन मीट्रिक्स और शिकायत जांच।' : 'Live multi-tier service desk monitoring, SLA adherence metrics, and grievance investigations.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'सहायता एवं हेल्पडेस्क' : 'Support & Helpdesk' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title={isHindi ? 'टिकट रीफ्रेश करें' : 'Refresh Tickets'}
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'टिकट सिंक करें' : 'Sync Tickets')}
          </Button>
        }
      />

      {/* Dynamic Live KPI Strip */}
      <div className="kpi-grid">
        {kpiStats.map((kpi, idx) => (
          <StatCard
            key={idx}
            title={kpi.title}
            value={kpi.value}
            subtitle={kpi.subtitle}
          />
        ))}
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <div className="flex flex-col bar-row items-center justify-between gap-4 p-2">
          <div className="relative w-full bar-search">
            <Search className="absolute left-3 icon-center-y h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={isHindi ? 'टिकट संख्या, शिकायतकर्ता या कीवर्ड से खोजें...' : 'Search by Ticket No, Complainant, or Keyword...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full bar-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="form-control"
            >
              <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
              <option value="OPEN">{isHindi ? 'खुला (Open)' : 'Open'}</option>
              <option value="ASSIGNED">{isHindi ? 'आवंटित (Assigned)' : 'Assigned'}</option>
              <option value="IN_PROGRESS">{isHindi ? 'प्रगति पर (In Progress)' : 'In Progress'}</option>
              <option value="RESOLVED">{isHindi ? 'सुलझाया गया (Resolved)' : 'Resolved'}</option>
              <option value="CLOSED">{isHindi ? 'बंद (Closed)' : 'Closed'}</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="form-control"
            >
              <option value="">{isHindi ? 'सभी गंभीरताएं' : 'All Severities'}</option>
              <option value="LOW">{isHindi ? 'कम (Low)' : 'Low'}</option>
              <option value="MEDIUM">{isHindi ? 'मध्यम (Medium)' : 'Medium'}</option>
              <option value="HIGH">{isHindi ? 'उच्च (High)' : 'High'}</option>
              <option value="CRITICAL">{isHindi ? 'गंभीर (Critical)' : 'Critical'}</option>
            </select>

            {(statusFilter || severityFilter || searchTerm) && (
              <button
                onClick={() => {
                  setStatusFilter('');
                  setSeverityFilter('');
                  setSearchTerm('');
                }}
                className="text-xs text-rose-600 hover-text-bad font-medium px-2 py-1 rounded"
              >
                {isHindi ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Table */}
      <Card title={isHindi ? 'शिकायत एवं सहायता टिकट' : 'Grievance & Support Tickets'} subtitle={isHindi ? `${tickets.length} डेटाबेस रिकॉर्ड दिख रहे हैं` : `Showing ${tickets.length} database records`}>
        {isLoading ? (
          <Loader label={isHindi ? 'सर्वर से टिकट लोड हो रहे हैं' : 'Loading tickets from server'} />
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <HelpCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'कोई सहायता टिकट नहीं मिला' : 'No support tickets found'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'शिकायत रजिस्ट्री साफ है' : 'Grievance registry is clear'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={tickets} />
        )}
      </Card>

    </div>
  );
}
