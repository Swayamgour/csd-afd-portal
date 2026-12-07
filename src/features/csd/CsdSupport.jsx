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

export default function CsdSupport() {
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
      { title: 'Open Tickets', value: open, subtitle: 'Unassigned / New' },
      { title: 'In Progress / Assigned', value: inProgress, subtitle: 'Being Investigated' },
      { title: 'Resolved & Closed', value: resolved + closed, subtitle: `${total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0}% Resolution Rate` },
      { title: 'SLA Breached', value: breached, subtitle: breached > 0 ? 'Critical Attention' : 'Compliant' },
    ];
  }, [tickets]);

  const columns = [
    {
      header: 'Ticket No',
      accessor: 'ticketNo',
      render: (row) => <span className="font-mono font-bold text-brand">{row.ticketNo}</span>,
    },
    {
      header: 'Complainant / Requester',
      accessor: 'requester',
      render: (row) => (
        <div>
          <div className="font-semibold text-xs text-ink">{row.requester?.name || 'Authorized Beneficiary'}</div>
          <div className="text-tiny text-muted font-mono">{row.requester?.mobile || row.requester?.email || row.requester?.userType}</div>
        </div>
      ),
    },
    {
      header: 'Subject & Category',
      accessor: 'subject',
      render: (row) => (
        <div>
          <div className="font-medium text-xs text-slate-800 line-clamp-1">{row.subject}</div>
          <span className="badge-pill badge-outline badge-sm text-tiny uppercase font-mono">{row.category}</span>
        </div>
      ),
    },
    {
      header: 'Severity',
      accessor: 'severity',
      render: (row) => {
        const v = row.severity || 'MEDIUM';
        return <Badge variant={v === 'CRITICAL' ? 'danger' : v === 'HIGH' ? 'warning' : 'neutral'}>{v}</Badge>;
      },
    },
    {
      header: 'Status',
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
      header: 'Assigned To',
      accessor: 'assignedTo',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.assignedTo?.name || row.assignedGroup || 'Unassigned Queue'}
        </span>
      ),
    },
    {
      header: 'Logged Date',
      accessor: 'createdAt',
      render: (row) => <span className="text-xs text-muted font-mono">{formatDate(row.createdAt)}</span>,
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (row) => (
        <div className="csd-action-row">
          <button
            type="button"
            onClick={() => navigate(`/csd/support/${row._id || row.id}`)}
            className="csd-btn-action-view"
            title="Inspect Ticket Details"
          >
            <Eye size={13} /> View
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="csd-support-page space-y-6">
      <PageHeader
        title="Helpdesk & Grievance Directorate Oversight"
        subtitle="Live multi-tier service desk monitoring, SLA adherence metrics, and grievance investigations."
        breadcrumbs={[
          { label: 'Portal Administration', href: '/admin/dashboard' },
          { label: 'Support & Helpdesk' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Refresh Tickets"
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? 'Syncing...' : 'Sync Tickets'}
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
              placeholder="Search by Ticket No, Complainant, or Keyword..."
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
              <option value="">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="form-control"
            >
              <option value="">All Severities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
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
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Table */}
      <Card title="Grievance & Support Tickets" subtitle={`Showing ${tickets.length} database records`}>
        {isLoading ? (
          <Loader label="Loading tickets from server" />
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <HelpCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">No support tickets found</p>
            <p className="text-xs text-slate-400 mt-1">Grievance registry is clear</p>
          </div>
        ) : (
          <DataTable columns={columns} data={tickets} />
        )}
      </Card>

    </div>
  );
}
