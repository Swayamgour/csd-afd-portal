import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useGetDealerRequestByIdQuery } from '../../redux/api/dealerRequestApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import DealerRequestDetail from './DealerRequestDetail.jsx';
import OemActions from './OemActions.jsx';
import AdminActions from './AdminActions.jsx';
import DepotActions from './DepotActions.jsx';
import { statusMeta } from './dealerRequestUtils.js';
import { useTranslation } from '../../i18n/index.js';

const MODE_CONFIG = {
  oem: {
    portalLabel: 'OEM Portal',
    portalLabelHi: 'OEM पोर्टल',
    dashboardHref: '/oem/dashboard',
    listRoute: '/oem/dealer-requests',
    oemView: true,
    depotView: false,
    renderActions: (detail, close) => <OemActions request={detail} close={close} />,
  },
  csd: {
    portalLabel: 'Admin',
    portalLabelHi: 'प्रशासन',
    dashboardHref: '/csd/dashboard',
    listRoute: '/csd/dealer-requests',
    oemView: false,
    depotView: false,
    renderActions: (detail, close) => (
      <AdminActions key={`${detail._id}-${detail.status}`} request={detail} close={close} />
    ),
  },
  depot: {
    portalLabel: 'Depot Portal',
    portalLabelHi: 'डिपो पोर्टल',
    dashboardHref: '/depot/dashboard',
    listRoute: '/depot/dealer-requests',
    oemView: false,
    depotView: true,
    renderActions: (detail, close) => <DepotActions request={detail} close={close} />,
  },
};

export default function DealerRequestDetailPage({ mode = 'oem' }) {
  const { isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const cfg = MODE_CONFIG[mode] || MODE_CONFIG.oem;

  const { data: detail, isLoading, isFetching, isError, error } = useGetDealerRequestByIdQuery(id, {
    skip: !id,
  });

  const goBack = () => navigate(cfg.listRoute);
  const meta = detail ? statusMeta(detail.status) : null;

  return (
    <div className="dealer-request-detail-page">
      <PageHeader
        title={
          detail
            ? (isHindi ? `डीलर अनुरोध ${detail.requestNo}` : `Dealer request ${detail.requestNo}`)
            : (isHindi ? 'डीलर अनुरोध' : 'Dealer request')
        }
        subtitle={detail?.dealer?.name}
        breadcrumbs={[
          { label: isHindi ? cfg.portalLabelHi : cfg.portalLabel, href: cfg.dashboardHref },
          { label: isHindi ? 'डीलर अनुरोध' : 'Dealer Requests', href: cfg.listRoute },
          { label: detail?.requestNo || (isHindi ? 'अनुरोध विवरण' : 'Request Details') },
        ]}
        actions={
          <div className="row align-center gap-1">
            {meta && <Badge variant={meta.variant}>{isHindi ? meta.labelHi || meta.label : meta.label}</Badge>}
            <Button variant="outline" size="sm" icon={ArrowLeft} onClick={goBack}>
              {isHindi ? 'अनुरोधों पर वापस जाएं' : 'Back to requests'}
            </Button>
          </div>
        }
      />

      <Card>
        {isLoading || (isFetching && !detail) ? (
          <Loader label={isHindi ? 'डीलर अनुरोध लोड हो रहा है…' : 'Loading dealer request…'} />
        ) : isError || !detail ? (
          <div>
            <div className="alert-banner error small mb-2 row align-center gap-1" role="alert">
              <AlertCircle size={16} />
              <span>{getErrorMessage(error, isHindi ? 'डीलर अनुरोध नहीं मिला या लोड नहीं हो सका।' : 'Dealer request not found or could not be loaded.')}</span>
            </div>
            <Button variant="outline" size="sm" icon={ArrowLeft} onClick={goBack}>
              {isHindi ? 'अनुरोधों पर वापस जाएं' : 'Back to requests'}
            </Button>
          </div>
        ) : (
          <>
            <DealerRequestDetail
              request={detail}
              oemView={cfg.oemView}
              depotView={cfg.depotView}
            />
            {cfg.renderActions && (
              <div style={{ borderTop: '1px solid var(--border, #e2e8f0)', paddingTop: 16, marginTop: 16 }}>
                {cfg.renderActions(detail, goBack)}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
