import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Timeline from '../../components/common/Timeline.jsx';
import { EmptyState } from '../../components/common/States.jsx';
import { useGetOrderByIdQuery } from '../../redux/api/demandApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function BeneficiaryOrderDetail() {
  const { t, locale, isHindi } = useTranslation();
  const { id } = useParams();
  const decodedId = decodeURIComponent(id);

  const { data: orderData, isLoading: loading, isError, error, refetch } = useGetOrderByIdQuery(decodedId);

  const order = orderData?.data || orderData;

  if (loading) return <Loader label={isHindi ? 'सीएसडी अभिलेखों से सप्लाई ऑर्डर प्राप्त हो रहा है...' : 'Retrieving supply order from CSD logs...'} />;

  if (isError || !order) {
    return (
      <EmptyState
        title={isHindi ? 'ऑर्डर नहीं मिला' : 'Order Not Found'}
        message={getErrorMessage(error, isHindi ? 'डिपो अभिलेखों में यह सप्लाई ऑर्डर नहीं मिला।' : 'The supply order could not be located in depot logs.')}
        action={
          <Link to="/beneficiary/orders" className="btn btn-primary">
            {isHindi ? 'ऑर्डर सूची पर लौटें' : 'Back to Orders'}
          </Link>
        }
      />
    );
  }

  const item = order.items?.[0] || {};
  const chassisNo = order.delivery?.chassisNo || order.delivery?.trackingNo || order.chassisNumber || '';
  const engineNo = order.delivery?.engineNo || order.engineNumber || '';
  const addr = order.delivery?.address || {};
  const deliveryAddrText = [addr.address, addr.city, addr.state, addr.pinCode].filter(Boolean).join(', ');

  const timelineItems = (Array.isArray(order.statusHistory) && order.statusHistory.length > 0)
    ? order.statusHistory.map((h, i) => ({
        step: String(h.to || h.status || '').replace(/_/g, ' '),
        date: new Date(h.at || order.createdAt).toLocaleDateString(locale),
        status: i === order.statusHistory.length - 1 ? 'current' : 'completed',
        note: h.note || `${isHindi ? 'ऑर्डर' : 'Order'} ${order.orderNo || order._id}`,
      }))
    : [
        {
          step: isHindi ? 'सप्लाई ऑर्डर जारी' : 'Supply Order Issued',
          date: new Date(order.createdAt).toLocaleDateString(locale),
          status: 'completed',
          note: `${isHindi ? 'प्रमाणित सप्लाई ऑर्डर संख्या:' : 'Certified Supply Order No:'} ${order.orderNo || order._id}`,
        },
        {
          step: isHindi ? 'OEM फ़ैक्टरी आवंटन' : 'OEM Factory Allocation',
          date: chassisNo ? (isHindi ? 'आवंटित' : 'Allocated') : (isHindi ? 'आवंटन जारी' : 'In Allocation'),
          status: chassisNo ? 'completed' : 'current',
          note: chassisNo ? `${isHindi ? 'चेसिस:' : 'Chassis:'} ${chassisNo}` : (isHindi ? 'फ़ैक्टरी आवंटन प्रक्रिया में है' : 'Factory allocation in progress'),
        },
        {
          step: isHindi ? 'डीलरशिप प्रेषण एवं निरीक्षण' : 'Dealership Dispatch & Inspection',
          date: order.status === 'DELIVERED' ? (isHindi ? 'वितरित' : 'Delivered') : (isHindi ? 'मार्ग में' : 'In Transit'),
          status: order.status === 'DELIVERED' ? 'completed' : chassisNo ? 'current' : 'pending',
          note: isHindi ? 'प्री-डिलीवरी निरीक्षण एवं PDI हैंडओवर' : 'Pre-delivery inspection & PDI handover',
        },
      ];

  return (
    <div className="order-detail-page">
      <div className="mb-2">
        <Link to="/beneficiary/orders" className="row align-center gap-1 link small font-semibold">
          <ArrowLeft size={16} />
          {isHindi ? 'सभी ऑर्डर पर वापस जाएं' : 'Back to All Orders'}
        </Link>
      </div>

      <PageHeader
        title={`${isHindi ? 'सप्लाई ऑर्डर' : 'Supply Order'} · ${order.orderNo || order._id?.slice(-8).toUpperCase()}`}
        subtitle={`${isHindi ? 'जारी तिथि' : 'Issued on'} ${new Date(order.createdAt).toLocaleDateString(locale)}`}
        badge={<StatusBadge status={order.status} />}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              icon={Download}
              onClick={() => alert(`${isHindi ? 'प्रमाणित सप्लाई ऑर्डर PDF डाउनलोड हो रही है:' : 'Downloading Certified Supply Order PDF:'} ${order.orderNo || order._id}`)}
            >
              {isHindi ? 'प्रमाणित प्रति डाउनलोड करें' : 'Download Certified Copy'}
            </Button>
          </div>
        }
      />

      <div className="grid-2-col gap-2 mb-3">
        {/* Left Column: Order Meta */}
        <div className="flex-col gap-2">
          <Card title={isHindi ? 'वाहन आवंटन विनिर्देश' : 'Vehicle Allocation Specification'}>
            <div className="info-kv-list">
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'उत्पाद / आइटम:' : 'Product / Item:'}</span>
                <span className="font-semibold">
                  {item.name || order.productName || 'AFD Item'}
                  {item.sku ? ` (SKU: ${item.sku})` : ''}
                </span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'मांग संदर्भ:' : 'Demand Reference:'}</span>
                <span className="font-semibold text-brand font-mono">
                  {order.demandId?.demandNo || (typeof order.demandId === 'string' ? order.demandId : (isHindi ? 'प्रत्यक्ष' : 'Direct'))}
                  {order.demandId?.supplyOrderNo ? ` · SO: ${order.demandId.supplyOrderNo}` : ''}
                </span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'डीलर / डिपो / यूआरसी:' : 'Dealer / Depot / URC:'}</span>
                <span className="text-right">
                  {[order.dealerId?.name, order.depotId?.name, order.urcId?.name].filter(Boolean).join(' · ') || '—'}
                </span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'आवंटित चेसिस / VIN:' : 'Allocated Chassis / VIN:'}</span>
                <span className="font-mono font-bold text-brand">{chassisNo || (isHindi ? 'आवंटन जारी' : 'In Allocation')}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'इंजन संख्या:' : 'Engine Number:'}</span>
                <span className="font-mono">{engineNo || (isHindi ? 'आवंटन जारी' : 'In Allocation')}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'डिलीवरी पता:' : 'Delivery Address:'}</span>
                <span className="text-right">{deliveryAddrText || '—'}</span>
              </div>
              <div className="kv-row between small py-1 border-bottom">
                <span className="muted">{isHindi ? 'कुल ऑर्डर राशि:' : 'Total Order Amount:'}</span>
                <span className="font-bold text-green">
                  ₹ {Number(order.amount || 0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="kv-row between small py-1">
                <span className="muted">{isHindi ? 'ऑर्डर स्थिति:' : 'Order Status:'}</span>
                <StatusBadge status={order.status} />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Timeline */}
        <div className="flex-col gap-2">
          <Card title={isHindi ? 'माइलस्टोन पूर्ति ट्रैकर' : 'Milestone Fulfillment Tracker'} subtitle={isHindi ? 'डिपो एवं डीलर स्तर पर लाइव ट्रैकिंग' : 'Live tracking across Depot & Dealer'}>
            <Timeline items={timelineItems} />
          </Card>
        </div>
      </div>
    </div>
  );
}
