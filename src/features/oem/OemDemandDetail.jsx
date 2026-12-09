import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import Loader from '../../components/common/Loader.jsx';
import { formatCurrency, formatDate } from '../../utils/formatters.js';
import { useGetOemDemandByIdQuery } from '../../redux/api/oemApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { useTranslation } from '../../i18n/index.js';

export function OemDemandDetail() {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: demandDetail, isLoading, isFetching, isError, error } = useGetOemDemandByIdQuery(id, {
    skip: !id,
  });

  const goBack = () => navigate('/oem/demands');

  return (
    <div className="oem-demand-detail-page space-y-6">
      <PageHeader
        title={demandDetail ? `${isHindi ? 'मांग संदर्भ:' : 'Demand Ref:'} ${demandDetail.demandNo || demandDetail._id}` : (isHindi ? 'मांग विवरण' : 'Demand Details')}
        subtitle={isHindi ? 'स्वीकृत रक्षा खरीद मांग प्रोफ़ाइल' : 'Sanctioned Defence Purchase Demand Profile'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'मांगें' : 'Demands', href: '/oem/demands' },
          { label: demandDetail?.demandNo || (isHindi ? 'विवरण' : 'Details') },
        ]}
        actions={
          <div className="row align-center gap-1">
            {demandDetail?.status && <StatusBadge status={demandDetail.status} />}
            <Button variant="outline" size="sm" icon={ArrowLeft} onClick={goBack}>
              {isHindi ? 'मांगों पर वापस जाएं' : 'Back to Demands'}
            </Button>
          </div>
        }
      />

      <Card>
        {isLoading || (isFetching && !demandDetail) ? (
          <Loader label={isHindi ? 'मांग विनिर्देश लोड हो रहे हैं...' : 'Loading demand specifications...'} />
        ) : isError || !demandDetail ? (
          <div>
            <div className="alert-banner error small mb-2 row align-center gap-1" role="alert">
              <AlertCircle size={16} />
              <span>{getErrorMessage(error, isHindi ? 'मांग लोड नहीं हो सकी।' : 'Demand could not be loaded.')}</span>
            </div>
            <Button variant="outline" size="sm" icon={ArrowLeft} onClick={goBack}>
              {isHindi ? 'मांगों पर वापस जाएं' : 'Back to Demands'}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 cols-md-4 gap-3 p-3 bg-slate-50 rounded-lg text-sm border">
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'मांग संख्या:' : 'Demand Number:'}</span>
                <span className="font-mono font-semibold text-brand">{demandDetail.demandNo || demandDetail._id}</span>
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'स्थिति:' : 'Status:'}</span>
                <StatusBadge status={demandDetail.status} />
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'वाहन मॉडल:' : 'Vehicle Model:'}</span>
                <span className="font-medium">
                  {demandDetail.productSnapshot?.name || demandDetail.productId?.name || '—'}
                </span>
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'सीएसडी इंडेक्स / SKU:' : 'CSD Index / SKU:'}</span>
                <span className="font-mono">
                  {demandDetail.productSnapshot?.sku || demandDetail.productId?.sku || '—'}
                </span>
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'आवंटित डीलरशिप:' : 'Assigned Dealership:'}</span>
                <span className="font-medium">{demandDetail.dealerId?.name || '—'}</span>
                {(demandDetail.dealerId?.city || demandDetail.dealerId?.state) && (
                  <span className="muted small block">
                    {[demandDetail.dealerId.city, demandDetail.dealerId.state].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'क्षेत्रीय सीएसडी डिपो:' : 'Regional CSD Depot:'}</span>
                <span>{demandDetail.depotId?.name || '—'}</span>
                {(demandDetail.depotId?.city || demandDetail.depotId?.state) && (
                  <span className="muted small block">
                    {[demandDetail.depotId.city, demandDetail.depotId.state].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'स्वीकृत कुल मूल्य:' : 'Sanctioned Total:'}</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatCurrency(demandDetail.totalAmount || 0)}
                </span>
              </div>
              <div>
                <span className="text-muted block text-xs">{isHindi ? 'भुगतान स्थिति:' : 'Payment Status:'}</span>
                <span className="badge badge-success">{demandDetail.paymentStatus || 'PAID'}</span>
              </div>
              {demandDetail.urcId?.name && (
                <div>
                  <span className="text-muted block text-xs">{isHindi ? 'संबद्ध URC:' : 'Linked URC:'}</span>
                  <span>{demandDetail.urcId.name}</span>
                </div>
              )}
              {demandDetail.quantity != null && (
                <div>
                  <span className="text-muted block text-xs">{isHindi ? 'मात्रा:' : 'Quantity:'}</span>
                  <span className="font-semibold">{demandDetail.quantity}</span>
                </div>
              )}
              {demandDetail.createdAt && (
                <div>
                  <span className="text-muted block text-xs">{isHindi ? 'निर्मित दिनांक:' : 'Created At:'}</span>
                  <span>{formatDate(demandDetail.createdAt, true)}</span>
                </div>
              )}
            </div>

            {/* Sanitized Beneficiary Profile */}
            <div className="p-3 border rounded-lg text-sm bg-white">
              <h4 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                {isHindi ? 'लाभार्थी कोटा जानकारी' : 'Beneficiary Quota Information'}
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted block">{isHindi ? 'पात्रता श्रेणी:' : 'Entitlement Category:'}</span>
                  <span className="font-medium">
                    {demandDetail.beneficiarySnapshot?.category || demandDetail.beneficiaryId?.category || (isHindi ? 'सशस्त्र बल कार्मिक' : 'Armed Forces Personnel')}
                  </span>
                </div>
                <div>
                  <span className="text-muted block">{isHindi ? 'सेवा विवरण:' : 'Service Details:'}</span>
                  <span className="font-mono">
                    {demandDetail.beneficiarySnapshot?.serviceNumber || demandDetail.beneficiaryId?.serviceNumber || (isHindi ? 'सत्यापित रक्षा रिकॉर्ड' : 'Verified Defence Record')}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Records */}
            {Array.isArray(demandDetail.payments) && demandDetail.payments.length > 0 && (
              <div className="p-3 border rounded-lg text-sm bg-white">
                <h4 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                  {isHindi ? 'भुगतान रिकॉर्ड' : 'Payment Records'}
                </h4>
                <div className="space-y-2">
                  {demandDetail.payments.map((p, idx) => (
                    <div key={p._id || p.paymentNo || idx} className="between align-center p-2 bg-slate-50 rounded border text-xs">
                      <div>
                        <span className="font-mono font-semibold">{p.paymentNo || (isHindi ? 'भुगतान' : 'Payment')}</span>
                        {p.method && <span className="muted"> · {p.method.replace(/_/g, ' ')}</span>}
                      </div>
                      <div className="row align-center gap-2">
                        <span className="font-mono font-bold">{formatCurrency(p.amount || 0)}</span>
                        <StatusBadge status={p.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status History */}
            {Array.isArray(demandDetail.statusHistory) && demandDetail.statusHistory.length > 0 && (
              <div className="p-3 border rounded-lg text-sm bg-white">
                <h4 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                  {isHindi ? 'स्थिति समयरेखा' : 'Status Timeline'}
                </h4>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {[...demandDetail.statusHistory].reverse().map((h, i) => (
                    <li key={i} className="text-xs" style={{ marginBottom: 4 }}>
                      <b>{String(h.to || h.status || '').replace(/_/g, ' ')}</b>
                      {h.at && <span className="muted"> · {formatDate(h.at, true)}</span>}
                      {h.note && <div className="muted">{h.note}</div>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

export default OemDemandDetail;
