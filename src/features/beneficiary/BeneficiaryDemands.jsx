import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, Search, Eye, Filter, RefreshCw, AlertCircle, Clock, CreditCard, RotateCcw, X, Car, Building2, CheckCircle2, ShieldCheck, FileText, Calendar, Palette } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { isPayable } from '../../utils/demandStatus.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';
const isAwaitingApproval = (d) => (d.status || '').toUpperCase() === 'CREATED';

export function BeneficiaryDemands() {
  const { t, locale, isHindi } = useTranslation();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const {
    data: demandsData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useGetDemandsQuery();

  const allDemands = useMemo(() => {
    return demandsData?.items || (Array.isArray(demandsData) ? demandsData : []);
  }, [demandsData]);

  // Summary Metrics
  const sanctionedCount = useMemo(() => {
    return allDemands.filter(isPayable).length;
  }, [allDemands]);

  const underReviewCount = useMemo(() => {
    return allDemands.filter((d) =>
      ['CREATED', 'PROCESSING', 'DEPOT_PROCESSING', 'DEALER_VERIFICATION'].includes(
        (d.status || '').toUpperCase()
      )
    ).length;
  }, [allDemands]);

  const completedCount = useMemo(() => {
    return allDemands.filter((d) =>
      ['SUPPLY_ORDER_ISSUED', 'COMPLETED', 'DELIVERED'].includes((d.status || '').toUpperCase())
    ).length;
  }, [allDemands]);

  // Client-side instant filter and search
  const filteredDemands = useMemo(() => {
    return allDemands.filter((d) => {
      // 1. Status Filter
      if (statusFilter !== 'All') {
        const norm = (d.status || '').toUpperCase();
        if (statusFilter === 'APPROVED') {
          if (!['APPROVED', 'PAYMENT_PENDING'].includes(norm)) return false;
        } else if (norm !== statusFilter) {
          return false;
        }
      }

      // 2. Search Query
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase().trim();
      const dNo = String(d.demandNo || d._id || '').toLowerCase();
      const pName = String(d.productId?.name || d.productName || '').toLowerCase();
      const depot = String(d.depotId?.name || '').toLowerCase();
      const color = String(d.selectedColor || '').toLowerCase();

      return dNo.includes(q) || pName.includes(q) || depot.includes(q) || color.includes(q);
    });
  }, [allDemands, statusFilter, searchTerm]);

  const columns = [
    {
      header: 'Demand No',
      accessor: 'demandNo',
      render: (row) => {
        const dNo = row.demandNo || row._id?.slice(-8).toUpperCase() || 'DEM-PENDING';
        const dateStr = row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }) : null;

        return (
          <div>
            <Link
              to={`/beneficiary/demands/${row._id || row.id}`}
              className="font-semibold text-brand font-mono block link-hover-underline"
              title="View Demand Details"
            >
              {dNo}
            </Link>
            {dateStr && (
              <span className="micro muted flex items-center gap-1 mt-0-25">
                <Calendar size={11} /> {dateStr}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Vehicle / Item',
      accessor: 'productId',
      render: (row) => {
        const p = row.productId || {};
        const pName = p.name || row.productName || 'Allocated AFD Vehicle';
        const sku = p.sku || row.sku;

        return (
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-brand flex items-center justify-center flex-shrink-0 mt-0-5">
              <Car size={16} />
            </div>
            <div>
              <span className="font-semibold text-navy block text-line-height-tight">
                {pName}
              </span>
              <div className="row gap-0-5 align-center mt-0-25 flex-nowrap">
                {sku && <span className="micro muted font-mono whitespace-nowrap">SKU: {sku}</span>}
                {row.selectedColor && (
                  <span className="badge micro info whitespace-nowrap ic-inline">
                    <Palette size={12} /> {row.selectedColor}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Total Price',
      accessor: 'totalAmount',
      render: (row) => {
        const price = row.totalAmount ?? row.totalPrice ?? 0;
        return (
          <div>
            <span className="font-bold text-navy block" style={{ whiteSpace: 'nowrap' }}>
              ₹ {Number(price).toLocaleString('en-IN')}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Depot / Dealer',
      accessor: 'depotId',
      render: (row) => {
        const depotName = row.depotId?.name || 'Assigned CSD Depot';
        return (
          <div className="flex items-center gap-tight">
            <Building2 size={14} className="text-slate-400 flex-shrink-0" />
            <span className="text-xs text-slate-700 font-medium block">
              {depotName}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (row) => {
        const norm = (row.status || '').toUpperCase();
        const isApprovedAndPayable = isPayable(row);

        return (
          <div className="flex items-center gap-2">
            <Link
              to={`/beneficiary/demands/${row._id || row.id}`}
              className="btn sm out"
              title="View full demand workflow and sanction records"
            >
              <Eye size={13} />
              <span>Details</span>
            </Link>

            {isApprovedAndPayable && (
              <Link
                to={`/beneficiary/demands/${row._id || row.id}`}
                className="btn sm"
                style={{
                  background: '#16a34a',
                  borderColor: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                title="Demand is on hold. Complete payment"
              >
                <CreditCard size={13} />
                <span>Pay Now</span>
              </Link>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="beneficiary-demands-page">
      {/* 1. Header Bar */}
      <PageHeader
        title={t('beneficiary.demands.title')}
        subtitle={t('beneficiary.demands.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/products" className="btn btn-primary font-bold">
              <PlusCircle size={15} />
              <span>{isHindi ? 'नई मांग' : 'New Demand'}</span>
            </Link>
          </div>
        }
      />

      {/* 2. Statistical Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="panel p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{isHindi ? 'कुल AFD मांगें' : 'Total AFD Demands'}</span>
            <FileText size={18} className="text-blue-500" />
          </div>
          <div className="h2 text-ink font-bold">{allDemands.length}</div>
          <span className="micro muted">{isHindi ? 'सभी जमा की गई मांगें' : 'All Lifetime Submitted Demands'}</span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{isHindi ? 'स्वीकृत · भुगतान देय' : 'Approved · Payment Due'}</span>
            <CreditCard size={18} className="text-emerald-600" />
          </div>
          <div className="h2 text-emerald-600 font-bold">{sanctionedCount}</div>
          <span className="micro text-emerald-700 font-medium">
            {sanctionedCount > 0 ? (isHindi ? 'कार्रवाई आवश्यक · भुगतान पूरा करें' : 'Action Required · Complete payment') : (isHindi ? 'कोई भुगतान बकाया नहीं' : 'No payment due')}
          </span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{isHindi ? 'डिपो पर लंबित' : 'Pending at Depot'}</span>
            <Clock size={18} className="text-amber-500" />
          </div>
          <div className="h2 text-ink font-bold">{underReviewCount}</div>
          <span className="micro muted">{isHindi ? 'भुगतान पूर्ण · डिपो सत्यापन जारी' : 'Payment done · depot verifying'}</span>
        </div>

        <div className="panel p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="row between align-center mb-1">
            <span className="small muted font-medium">{isHindi ? 'सप्लाई ऑर्डर / वितरित' : 'Supply Orders / Delivered'}</span>
            <CheckCircle2 size={18} className="text-info" />
          </div>
          <div className="h2 text-ink font-bold">{completedCount}</div>
          <span className="micro muted">{isHindi ? 'यूआरसी को सप्लाई ऑर्डर जारी या डिलीवरी पूर्ण' : 'Supply order issued to URC or delivered'}</span>
        </div>
      </div>

      {/* 3. Sanction Action Alert (if any demands are payable) */}
      {sanctionedCount > 0 && (
        <div className="panel p-3 mb-4 bg-emerald-50 border border-emerald-200 rounded-lg row between align-center">
          <div className="row align-center gap-1">
            <ShieldCheck size={24} className="text-emerald-600 flex-shrink-0" />
            <div>
              <span className="font-bold text-emerald-900 block small">
                {isHindi
                  ? `${sanctionedCount} मांगें डिपो द्वारा स्वीकृत — भुगतान सक्रिय`
                  : `${sanctionedCount} Demand${sanctionedCount > 1 ? 's' : ''} approved by depot — payment enabled`}
              </span>
              <span className="micro text-emerald-800">
                {isHindi
                  ? 'ऑनलाइन भुगतान करने या बैंक ट्रांसफर विवरण जमा करने के लिए "अभी भुगतान करें" पर क्लिक करें।'
                  : 'Click "Pay Now" to pay online or submit direct bank transfer details. The depot will then verify the payment and issue the Supply Order.'}
              </span>
            </div>
          </div>
          <Link
            to={`/beneficiary/demands/${allDemands.find(isPayable)?._id}`}
            className="btn sm"
            style={{ background: '#16a34a', borderColor: '#16a34a', color: '#fff' }}
          >
            <CreditCard size={14} />
            <span>{t('checkout.demands.payNow')}</span>
          </Link>
        </div>
      )}

      {/* 4. Enhanced Search & Filter Bar */}
      <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm mb-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-1 minw-280 items-center gap-2 border border-slate-300 rounded-lg px-3 py-2 bg-slate-50 focus-ring-within smooth">
          <Search size={16} className="text-slate-400 flex-shrink-0" />
          <input
            type="text"
            className="form-control"
            placeholder={t('beneficiary.demands.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-slate-400 hover-text-ink cursor-pointer"
              title={isHindi ? 'खोज साफ़ करें' : 'Clear search'}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-500 flex-shrink-0" />
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">{t('beneficiary.demands.allStatuses')} ({allDemands.length})</option>
            <option value="CREATED">{isHindi ? 'डिपो अनुमोदन लंबित' : 'Pending depot approval'}</option>
            <option value="APPROVED">{isHindi ? 'स्वीकृत (भुगतान सक्रिय)' : 'Approved (payment enabled)'}</option>
            <option value="PROCESSING">{isHindi ? 'डिपो पर लंबित (भुगतान सत्यापन)' : 'Pending at depot (payment verification)'}</option>
            <option value="SUPPLY_ORDER_ISSUED">{isHindi ? 'सप्लाई ऑर्डर जारी (URC)' : 'Supply order issued (URC)'}</option>
            <option value="COMPLETED">{isHindi ? 'डिलीवरी पूर्ण' : 'Delivery completed'}</option>
            <option value="CANCELLED">{isHindi ? 'रद्द' : 'Cancelled'}</option>
            <option value="REJECTED">{isHindi ? 'अस्वीकृत' : 'Rejected'}</option>
            <option value="REFUNDED">{isHindi ? 'रिफंड किया गया' : 'Refunded'}</option>
          </select>

          {(statusFilter !== 'All' || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearchTerm('');
              }}
              className="btn xs ghost text-slate-600 cursor-pointer row align-center gap-0-25"
              title={isHindi ? 'सभी फ़िल्टर रीसेट करें' : 'Reset all filters'}
            >
              <RotateCcw size={12} />
              <span>{t('common.reset')}</span>
            </button>
          )}
        </div>
      </div>

      {/* 5. Error Notice */}
      {isError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600" />
            <span>{getErrorMessage(error, isHindi ? 'मांग सूची लाने में विफल।' : 'Failed to fetch demands list.')}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t('common.retry')}
          </Button>
        </div>
      )}

      {/* 6. DataTable Register Card */}
      <Card
        title={isHindi ? 'मांग पंजी' : 'Demands Register'}
        subtitle={isHindi ? `डिपो में ${allDemands.length} में से ${filteredDemands.length} मांगें दिखाई जा रही हैं` : `Showing ${filteredDemands.length} of ${allDemands.length} demands with the depot`}
      >
        <DataTable
          columns={columns}
          data={filteredDemands}
          loading={isLoading}
          emptyTitle={t('checkout.demands.noDemandsTitle')}
          emptyText={
            searchTerm || statusFilter !== 'All'
              ? (isHindi ? 'वर्तमान खोज या फ़िल्टर मानदंड से कोई मांग मेल नहीं खाती।' : 'No demands match the current search or filter criteria. Try resetting filters.')
              : t('checkout.demands.noDemandsText')
          }
        />
      </Card>
    </div>
  );
}

export default BeneficiaryDemands;
