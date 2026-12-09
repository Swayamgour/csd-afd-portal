import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, FileText, CreditCard, Info, RefreshCw, Plus } from 'lucide-react';
import { useGetDemandsQuery, useCancelDemandMutation } from '../redux/api/demandApi.js';
import { useSubmitDirectTransferMutation } from '../redux/api/paymentApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isPayable, canCancel, canResubmit, paymentMethodLabel, paymentStatusLabel } from '../utils/demandStatus.js';
import { useDebounce } from '../hooks/useDebounce.js';
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from '../i18n/index.js';

export default function Demands() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, locale, isHindi } = useTranslation();

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [sortBy, setSortBy] = useState('date-desc');
  const [searchBy, setSearchBy] = useState('all');

  const {
    data: demandsData,
    isLoading: loading,
    refetch,
  } = useGetDemandsQuery({ q: debouncedSearch || undefined });

  const [cancelDemand] = useCancelDemandMutation();
  const handleCancelDemand = async (demandId) => {
    if (!window.confirm(t('checkout.demands.confirmCancel'))) return;
    try {
      await cancelDemand({ id: demandId, reason: 'Cancelled by beneficiary' }).unwrap();
      refetch();
    } catch (err) {
      window.alert(err?.data?.message || err?.message || t('checkout.demands.cancelFailed'));
    }
  };

  const [submitDirectTransfer] = useSubmitDirectTransferMutation();

  const demands = (demandsData?.items || []).map((d) => ({
    ...d,
    id: d._id || d.id,
    demandNo: d.demandNo,
    productName: d.productName || d.productSnapshot?.name || d.productId?.name || '',
    username: d.username || d.userId?.username || d.userId?.name,
  }));

  // Status explanation toggle
  const [showStatusLegend, setShowStatusLegend] = useState(true);

  // Helper for Status Badge styling matching CSD Portal
  const getStatusBadge = (status) => {
    const s = (status || '').toUpperCase().replace(/\s+/g, '_');
    switch (s) {
      case 'COMPLETED':
        return { className: 'status-badge-delivered', label: isHindi ? 'डिलीवरी पूर्ण' : 'Delivery completed' };
      case 'SUPPLY_ORDER_ISSUED':
        return { className: 'status-badge-issued', label: isHindi ? 'सप्लाई ऑर्डर जारी (URC)' : 'Supply order issued (URC)' };
      case 'PROCESSING':
      case 'DEPOT_PROCESSING':
        return { className: 'status-badge-processing', label: isHindi ? 'डिपो पर लंबित' : 'Pending at depot' };
      case 'DEALER_VERIFICATION':
        return { className: 'status-badge-processing', label: isHindi ? 'डीलर सत्यापन' : 'Dealer Verification' };
      case 'CREATED':
        return { className: 'status-badge-onhold', label: isHindi ? 'डिपो अनुमोदन लंबित' : 'Pending depot approval' };
      case 'APPROVED':
        return { className: 'status-badge-issued', label: isHindi ? 'स्वीकृत (भुगतान सक्रिय)' : 'Approved (payment enabled)' };
      case 'PAYMENT_PENDING':
        return { className: 'status-badge-pending', label: isHindi ? 'भुगतान लंबित' : 'Payment pending' };
      case 'REFUNDED':
        return { className: 'status-badge-onhold', label: isHindi ? 'रिफंड किया गया' : 'Refunded' };
      case 'REJECTED':
        return { className: 'status-badge-onhold', label: isHindi ? 'अस्वीकृत' : 'Rejected' };
      case 'CANCELLED':
        return { className: 'status-badge-onhold', label: isHindi ? 'रद्द' : 'Cancelled' };
      case 'EXPIRED':
        return { className: 'status-badge-onhold', label: isHindi ? 'समय-सीमा समाप्त' : 'Expired' };
      default:
        return { className: 'status-badge-default', label: status || (isHindi ? 'जमा' : 'Submitted') };
    }
  };

  return (
    <div className="demands-page-container">
      {/* Top Warning Banner from CSD Portal (Fig. 20) */}
      <div className="demands-top-notice">
        <span>
          {t('checkout.demands.helpdeskNoticePrefix')} <strong>022-79669455</strong> {t('checkout.demands.helpdeskEmailLabel')}{' '}
          <a href="mailto:supdtafd@csdindia.gov.in" className="demands-helpdesk-link">
            supdtafd@csdindia.gov.in
          </a>{' '}
          {t('checkout.demands.helpdeskNoticeSuffix')}
        </span>
        <button
          onClick={() => refetch()}
          className="btn-action-notes demands-refresh-btn"
          title={t('common.refresh')}
        >
          <RefreshCw size={13} /> {t('common.refresh')}
        </button>
      </div>

      {/* Header bar */}
      <div className="checkout-card-header demands-header-clean">
        <div>
          <h1 className="checkout-page-heading demands-title-clean">
            {t('checkout.demands.pageTitle')}
          </h1>
          <div className="checkout-page-subheading">
            {isHindi ? 'उपयोगकर्ता:' : 'User:'} <strong>{user?.username || 'DEMO'}</strong> • {isHindi ? 'कुल मांगें:' : 'Total demands:'}{' '}
            <strong className="demands-count-highlight">{demands.length}</strong>
          </div>
        </div>

        <Link
          to="/products"
          className="btn-primary-action"
        >
          <Plus size={16} />
          <span>{t('checkout.demands.newDemandBtn')}</span>
        </Link>
      </div>

      {/* Filter and Search Bar matching CSD Portal (Fig. 20 & 25) */}
      <div className="demands-filter-bar">
        <div className="demands-count-summary">
          {isHindi ? 'मांगों की संख्या:' : 'Number of demands:'} <span className="demands-count-highlight">{demands.length}</span>
        </div>

        <div className="demands-filter-row">
          <div className="demands-filter-group">
            <span className="demands-filter-label">{isHindi ? 'क्रम:' : 'Sort By:'}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="csd-form-select demands-filter-select"
            >
              <option value="date-desc">{isHindi ? 'नवीनतम तिथि' : 'Latest Date'}</option>
              <option value="date-asc">{isHindi ? 'सबसे पुरानी तिथि' : 'Oldest Date'}</option>
              <option value="amount-high">{isHindi ? 'राशि: अधिक से कम' : 'Amount: High to Low'}</option>
              <option value="amount-low">{isHindi ? 'राशि: कम से अधिक' : 'Amount: Low to High'}</option>
            </select>
          </div>

          <div className="demands-filter-group">
            <span className="demands-filter-label">{isHindi ? 'खोज क्षेत्र:' : 'Search By:'}</span>
            <select
              value={searchBy}
              onChange={(e) => setSearchBy(e.target.value)}
              className="csd-form-select demands-filter-select"
            >
              <option value="all">{isHindi ? 'सभी फ़ील्ड' : 'All Fields'}</option>
              <option value="demand">{isHindi ? 'मांग संख्या' : 'Demand No.'}</option>
              <option value="product">{isHindi ? 'उत्पाद' : 'Product'}</option>
              <option value="status">{isHindi ? 'स्थिति' : 'Status'}</option>
            </select>
          </div>

          <div className="demands-search-box">
            <input
              type="text"
              placeholder={t('checkout.demands.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="csd-form-input demands-search-input"
            />
            <Search size={14} color="#94a3b8" className="demands-search-icon" />
          </div>
        </div>
      </div>

      {/* Demands Table (Desktop View, Fig. 20 & 25) */}
      <div className="demands-table-wrapper">
        <div className="demands-table-scroll">
          <table className="demands-table">
            <thead>
              <tr>
                <th>{isHindi ? 'मांग' : 'Demand'}</th>
                <th>{isHindi ? 'तिथि' : 'Date'}</th>
                <th>{isHindi ? 'स्थिति' : 'Status'}</th>
                <th>{isHindi ? 'भुगतान विवरण' : 'Payment Details'}</th>
                <th>{isHindi ? 'कुल राशि' : 'Total'}</th>
                <th className="demands-th-action">{isHindi ? 'कार्रवाई' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="demands-empty-cell">
                    <Loader label={isHindi ? 'लाभार्थी मांगें लोड हो रही हैं' : 'Loading beneficiary demands'} />
                  </td>
                </tr>
              ) : demands.length === 0 ? (
                <tr>
                  <td colSpan="6" className="demands-empty-cell">
                    <FileText size={32} color="#cbd5e1" className="demands-empty-icon" />
                    {t('checkout.demands.noDemandsText')}
                  </td>
                </tr>
              ) : (
                demands.map((d) => {
                  const badge = getStatusBadge(d.status);
                  const displayTotal = d.totalText || (isHindi ? `1 आइटम के लिए ₹${(d.csdPrice || d.totalAmount || 0).toLocaleString(locale)}` : `₹${(d.csdPrice || d.totalAmount || 0).toLocaleString(locale)} for 1 item`);

                  return (
                    <tr key={d.id}>
                      {/* Demand Number & Username */}
                      <td>
                        <Link
                          to={`/demands/${encodeURIComponent(d.id)}`}
                          className="demand-id-link"
                        >
                          {d.demandNo || d.id}
                        </Link>
                        <div className="csd-form-helper-text">
                          {isHindi ? 'उपयोगकर्ता:' : 'Username:'} <strong>{d.username || d.beneficiaryName || 'DEMO'}</strong>
                        </div>
                        <div className="demand-product-subtext">
                          {d.productName}
                        </div>
                      </td>

                      {/* Date */}
                      <td className="demand-date-cell">
                        {d.displayDate || (d.createdAt ? new Date(d.createdAt).toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' }) : '—')}
                      </td>

                      {/* Status Badge */}
                      <td>
                        <span
                          className={`demand-status-badge ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {d.statusMeaning && (
                          <div className="csd-form-helper-text demand-status-meaning-text">
                            {d.statusMeaning}
                          </div>
                        )}
                      </td>

                      {/* Payment Details */}
                      <td className="demand-payment-cell">
                        <div><strong>{paymentMethodLabel(d.paymentMethod)}</strong></div>
                        <div className="csd-form-helper-text">{paymentStatusLabel(d.paymentStatus)}</div>
                        {d.razorpayId && (
                          <div className="demand-razorpay-id">
                            Txn ID: {d.razorpayId}
                          </div>
                        )}
                        {d.depot && (
                          <div className="csd-form-helper-text">
                            {t('checkout.beneficiaryCard.depot')}: <strong>{d.depot}</strong>
                          </div>
                        )}
                      </td>

                      {/* Total */}
                      <td className="demand-total-cell">
                        {displayTotal}
                      </td>

                      {/* Actions buttons matching Fig. 20 & 25 */}
                      <td className="demand-actions-cell">
                        <div className="demands-action-stack">
                          {/* View Button */}
                          <Link
                            to={`/demands/${encodeURIComponent(d._id || d.id)}`}
                            className="btn-action-view"
                          >
                            {t('common.view')}
                          </Link>

                          {/* Summary Sheet Button */}
                          <button
                            onClick={() => navigate(`/demands/${encodeURIComponent(d._id || d.id)}`)}
                            className="btn-action-summary"
                          >
                            {isHindi ? 'सारांश पत्र' : 'Summary Sheet'}
                          </button>

                          {canResubmit(d) && (
                            <Link
                              to={`/demands/${encodeURIComponent(d._id || d.id)}/resubmit`}
                              className="btn-action-upload-details"
                              style={{ fontWeight: 700, background: '#b45309', color: '#fff', border: '1px solid #92400e' }}
                            >
                              {t('checkout.demands.resubmitDemand')}
                            </Link>
                          )}

                          {/* Payment opens after the depot approves the demand */}
                          {isPayable(d) && (
                            <button
                              onClick={() => navigate(`/demands/${encodeURIComponent(d._id || d.id)}`)}
                              className="btn-action-upload-details"
                              style={{ fontWeight: 700, background: '#16a34a', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: '4px', border: '1px solid #15803d' }}
                            >
                              <CreditCard size={13} /> {t('checkout.demands.payNow')}
                            </button>
                          )}

                          {/* Cancel Demand */}
                          {canCancel(d) && (
                            <button
                              onClick={() => handleCancelDemand(d._id || d.id)}
                              className="btn-action-cancel"
                            >
                              {t('checkout.demands.cancelDemand')}
                            </button>
                          )}

                          {/* Notes */}
                          <button
                            onClick={() => navigate(`/demands/${encodeURIComponent(d._id || d.id)}`)}
                            className="btn-action-notes"
                          >
                            {isHindi ? 'टिप्पणियां' : 'Notes'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Definitions Table (Fig. 25 of CSD Manual) */}
      <div className="checkout-card">
        <div
          className="demand-status-toggle"
          onClick={() => setShowStatusLegend(!showStatusLegend)}
        >
          <h2 className="checkout-card-title">
            <Info size={18} color="#1e4fd8" />
            <span>{isHindi ? 'स्थितियों का अर्थ (सीएसडी लाभार्थी मैनुअल के अनुसार):' : 'Meaning of the status are as follows (from CSD Beneficiary Manual):'}</span>
          </h2>
        </div>

        {showStatusLegend && (
          <div className="demand-status-legend-table-scroll">
            <table className="demand-detail-meta-table">
              <thead>
                <tr className="demand-legend-header-row">
                  <th className="demand-legend-th-status">{isHindi ? 'स्थिति' : 'Status'}</th>
                  <th className="demand-legend-th-meaning">{isHindi ? 'अर्थ' : 'Meaning'}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="demand-legend-status-hold">{isHindi ? 'होल्ड पर (On hold)' : 'On hold'}</td>
                  <td>{isHindi ? 'भुगतान रसीद अपलोड करना आवश्यक है' : 'Payment Receipts needs to be uploaded'}</td>
                </tr>
                <tr>
                  <td className="demand-legend-status-pending">{isHindi ? 'भुगतान लंबित' : 'Payment Pending'}</td>
                  <td>{isHindi ? 'भुगतान लंबित है' : 'Payment pending'}</td>
                </tr>
                <tr>
                  <td className="demand-legend-status-processing">{isHindi ? 'प्रक्रियाधीन (Processing)' : 'Processing'}</td>
                  <td>{isHindi ? 'डिपो पर लंबित' : 'Pending on Depot'}</td>
                </tr>
                <tr>
                  <td className="demand-legend-status-issued">{isHindi ? 'सप्लाई ऑर्डर जारी' : 'Supply Order Issued'}</td>
                  <td>{isHindi ? 'यूआरसी (URC) के पास लंबित' : 'Pending with URC'}</td>
                </tr>
                <tr>
                  <td className="demand-legend-status-delivered">{isHindi ? 'डिलीवरी पूर्ण' : 'Delivery completed'}</td>
                  <td>{isHindi ? 'डीलर द्वारा उत्पाद वितरित कर दिया गया है' : 'Product has been delivered by the dealer'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
