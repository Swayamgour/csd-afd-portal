import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Eye, Users, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../permissions/roles.js';
import { useGetBeneficiariesQuery } from '../../redux/api/adminApi.js';
import { formatDate } from '../../utils/formatters.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdBeneficiaries() {
  const { isHindi } = useTranslation();
  const { user } = useAuth();
  const isDirector = user?.role === ROLES.CS_DIRECTOR;
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.verificationStatus = statusFilter;
    if (searchTerm) p.search = searchTerm;
    return p;
  }, [statusFilter, searchTerm]);

  const { data: beneficiariesData, isLoading, isFetching, refetch } = useGetBeneficiariesQuery(queryParams);

  const beneficiaries = useMemo(() => {
    if (Array.isArray(beneficiariesData)) return beneficiariesData;
    if (Array.isArray(beneficiariesData?.data)) return beneficiariesData.data;
    if (Array.isArray(beneficiariesData?.items)) return beneficiariesData.items;
    return [];
  }, [beneficiariesData]);

  const kpiStats = useMemo(() => {
    const total = beneficiaries.length;
    const approved = beneficiaries.filter(
      (b) => b.verificationStatus === 'APPROVED' || b.verificationStatus === 'VERIFIED'
    ).length;
    const pending = beneficiaries.filter(
      (b) => b.verificationStatus === 'PENDING' || !b.verificationStatus
    ).length;

    return [
      { title: isHindi ? 'कुल लाभार्थी' : 'Total Beneficiaries', value: total, subtitle: isHindi ? 'राष्ट्रीय रक्षा रजिस्ट्री' : 'National Defense Registry' },
      { title: isHindi ? 'सत्यापित प्रोफ़ाइल' : 'Verified Profiles', value: approved, subtitle: isHindi ? 'खरीद के लिए अधिकृत' : 'Authorized for Procurement' },
      { title: isHindi ? 'अनुमोदन लंबित' : 'Pending Approval', value: pending, subtitle: isHindi ? 'सीएस निदेशक सत्यापन प्रतीक्षित' : 'Awaiting CS Director Verification' },
      { title: isHindi ? 'अधिकार मोड' : 'Authority Mode', value: isDirector ? (isHindi ? 'अनुमोदन अधिकार' : 'Approval Authority') : (isHindi ? 'केवल-दृष्टि निदेशालय' : 'View-Only Directorate'), subtitle: isDirector ? (isHindi ? 'सीएस निदेशक कार्यकारी' : 'CS Director Executive') : (isHindi ? 'केवल देखने का अधिकार' : 'Strict View Only') },
    ];
  }, [beneficiaries, isDirector, isHindi]);

  const columns = [
    {
      header: isHindi ? 'सेवा / कार्ड सं.' : 'Service / Card No.',
      accessor: 'serviceNumber',
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-brand">{row.serviceNumber || row.cardId || 'DEF-SVC'}</span>
          {row.cardId && <div className="text-tiny text-muted font-mono">{isHindi ? 'कार्ड:' : 'Card:'} {row.cardId}</div>}
        </div>
      ),
    },
    {
      header: isHindi ? 'लाभार्थी नाम व रैंक' : 'Beneficiary Name & Rank',
      accessor: 'name',
      render: (row) => (
        <div>
          <span className="font-semibold text-xs block text-ink">{row.name}</span>
          <span className="text-tiny text-muted">{row.rank || (isHindi ? 'सशस्त्र बल सदस्य' : 'Armed Forces Member')} ({row.category || 'DEFENCE'})</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'वेतन स्तर' : 'Pay Level',
      accessor: 'payLevel',
      render: (row) => <span className="font-mono font-semibold text-xs">{isHindi ? `स्तर ${row.payLevel || '1'}` : `Level ${row.payLevel || '1'}`}</span>,
    },
    {
      header: isHindi ? 'सत्यापन स्थिति' : 'Verification Status',
      accessor: 'verificationStatus',
      render: (row) => {
        const isApproved = row.verificationStatus === 'APPROVED' || row.verificationStatus === 'VERIFIED';
        const isRejected = row.verificationStatus === 'REJECTED';
        return (
          <Badge variant={isApproved ? 'success' : isRejected ? 'danger' : 'warning'}>
            {isApproved ? (isHindi ? 'सत्यापित' : 'VERIFIED') : isRejected ? (isHindi ? 'अस्वीकृत' : 'REJECTED') : (isHindi ? 'लंबित' : 'PENDING')}
          </Badge>
        );
      },
    },
    {
      header: isHindi ? 'पंजीकरण दिनांक' : 'Registered Date',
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
            className="csd-btn-action-view"
            onClick={() => navigate(`/csd/beneficiaries/${row._id || row.id}`, { state: { row } })}
            title={isHindi ? 'लाभार्थी डोज़ियर देखें' : 'Inspect Beneficiary Dossier'}
          >
            <Eye size={13} /> {isHindi ? 'देखें' : 'View'}
          </button>
          {!isDirector && (row.verificationStatus === 'PENDING' || !row.verificationStatus) && (
            <span className="text-tiny text-amber-700 bg-amber-50 px-2 py-hair rounded border border-amber-200">
              {isHindi ? 'सीएस निदेशक अनुमोदन लंबित' : 'Pending CS Director Approval'}
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="csd-beneficiaries-page space-y-6">
      <PageHeader
        title={isHindi ? 'सशस्त्र बल लाभार्थी रजिस्ट्री' : 'Armed Forces Beneficiary Registry'}
        subtitle={isHindi ? 'सक्रिय सेवा कर्मियों, रक्षा पेंशनभोगियों और अधिकृत परिवार के सदस्यों का राष्ट्रीय डेटाबेस।' : 'National database of active service personnel, defense pensioners, and authorized family members.'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'लाभार्थी रजिस्ट्री' : 'Beneficiary Registry' },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            title={isHindi ? 'लाभार्थी ताज़ा करें' : 'Refresh Beneficiaries'}
          >
            {isFetching ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {isFetching ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'लाभार्थी सिंक करें' : 'Sync Beneficiaries')}
          </Button>
        }
      />

      {/* KPI Cards */}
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
              placeholder={isHindi ? 'सेवा सं., PAN या नाम से खोजें...' : 'Search by Service No, PAN, or Name...'}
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
              <option value="">{isHindi ? 'सभी सत्यापन स्थितियां' : 'All Verification Statuses'}</option>
              <option value="APPROVED">{isHindi ? 'सत्यापित / स्वीकृत' : 'Verified / Approved'}</option>
              <option value="PENDING">{isHindi ? 'सीएस निदेशक सत्यापन लंबित' : 'Pending CS Director Verification'}</option>
              <option value="REJECTED">{isHindi ? 'अस्वीकृत' : 'Rejected'}</option>
            </select>

            {(statusFilter || searchTerm) && (
              <button
                onClick={() => {
                  setStatusFilter('');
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
      <Card
        title={isHindi ? 'पात्र लाभार्थी' : 'Entitled Beneficiaries'}
        subtitle={isHindi ? `सर्वर से प्राप्त ${beneficiaries.length} रिकॉर्ड प्रदर्शित` : `Showing ${beneficiaries.length} records retrieved from server`}
      >
        {isLoading ? (
          <Loader label={isHindi ? 'रजिस्ट्री से लाभार्थी लोड हो रहे हैं' : 'Loading beneficiaries from registry'} />
        ) : beneficiaries.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'कोई लाभार्थी नहीं मिला' : 'No beneficiaries located'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'सेवा संख्या से खोजने का प्रयास करें' : 'Try searching by service number'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={beneficiaries} />
        )}
      </Card>

    </div>
  );
}
