import React, { useState } from 'react';
import { Truck, CheckCircle2, Check } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetOrdersQuery, useUpdateOrderStatusMutation } from '../../redux/api/demandApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function DealerOrders() {
  const { isHindi } = useTranslation();
  const { data: ordersData, isLoading, refetch } = useGetOrdersQuery();
  const [updateOrderStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const defaultNote = isHindi
    ? 'भौतिक निरीक्षण और सीएसडी स्मार्ट कार्ड सत्यापन के बाद ग्राहक को सुपुर्द किया गया।'
    : 'Delivered to customer after physical inspection and CSD Smart Card verification.';

  const [handoverModalOrder, setHandoverModalOrder] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState(defaultNote);
  const [toast, setToast] = useState('');

  const orders = ordersData?.items || [];

  const handleMarkDelivered = async () => {
    if (!handoverModalOrder) return;
    try {
      await updateOrderStatus({
        id: handoverModalOrder._id || handoverModalOrder.id,
        status: 'DELIVERED',
        note: deliveryNote
      }).unwrap();

      setToast(
        isHindi
          ? `${handoverModalOrder.orderNo || handoverModalOrder.id} के लिए डिलीवरी गेटपास दर्ज किया गया। लाभार्थी को सूचित किया गया।`
          : `Delivery gatepass recorded for ${handoverModalOrder.orderNo || handoverModalOrder.id}. Beneficiary notified.`
      );
      setHandoverModalOrder(null);
      refetch();
    } catch (err) {
      alert(err?.data?.message || err?.message || (isHindi ? 'डिलीवरी स्थिति अपडेट करने में विफल' : 'Failed to update delivery status'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'आपूर्ति आदेश सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => <span className="font-semibold text-brand font-mono">{r.orderNo || r.id}</span>
    },
    {
      header: isHindi ? 'लाभार्थी ग्राहक' : 'Beneficiary Customer',
      accessor: 'beneficiaryId',
      render: (r) => (
        <div>
          <span className="font-semibold block">
            {r.beneficiaryId?.name || r.beneficiaryId?.fullName || r.beneficiaryName || r.userId?.name || (isHindi ? 'सीएसडी लाभार्थी' : 'CSD Beneficiary')}
          </span>
          <span className="micro muted font-mono">
            {r.beneficiaryId?.cardId || r.beneficiaryId?.serviceNumber || r.serviceNumber || (isHindi ? 'रक्षा कार्मिक' : 'Defence Personnel')}
          </span>
        </div>
      )
    },
    {
      header: isHindi ? 'वाहन / वस्तु' : 'Vehicle / Item',
      accessor: 'items',
      render: (r) => {
        const item = r.items?.[0] || {};
        return <span className="font-medium small">{item.name || r.productName || (isHindi ? 'आवंटित वाहन' : 'Allocated Vehicle')}</span>;
      }
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />
    },
    {
      header: isHindi ? 'शोरूम सुपुर्दगी' : 'Showroom Handover',
      accessor: '_id',
      render: (r) =>
        r.status === 'DELIVERED' ? (
          <span className="small text-green font-semibold ic-inline"><CheckCircle2 size={14} /> {isHindi ? 'सुपुर्द और गेटपास जारी' : 'Delivered & Gatepass Issued'}</span>
        ) : (
          <Button
            size="sm"
            variant="primary"
            icon={Check}
            onClick={() => {
              setHandoverModalOrder(r);
              setDeliveryNote(defaultNote);
            }}
          >
            {isHindi ? 'सुपुर्द चिह्नित करें' : 'Mark Handed Over'}
          </Button>
        )
    }
  ];

  return (
    <div className="dealer-orders-page">
      <PageHeader
        title={isHindi ? 'शोरूम वाहन सुपुर्दगी एवं गेटपास डेस्क' : 'Showroom Vehicle Handover & Gatepass Desk'}
        subtitle={isHindi ? 'मूल रक्षा पहचान पत्र और सीएसडी आपूर्ति आदेश की जांच के बाद भौतिक डिलीवरी निष्पादित करें' : 'Execute physical deliveries upon inspecting original defence identity and CSD Supply Order'}
      />

      {toast && (
        <div className="alert-banner success mb-2 small row align-center gap-1" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {handoverModalOrder && (
        <Card
          className="mb-4 border-accent"
          title={
            isHindi
              ? `ग्राहक वाहन हैंडओवर की पुष्टि करें · ऑर्डर #${handoverModalOrder.orderNo || handoverModalOrder.id}`
              : `Confirm Customer Vehicle Handover · Order #${handoverModalOrder.orderNo || handoverModalOrder.id}`
          }
          subtitle={
            isHindi
              ? `लाभार्थी: ${handoverModalOrder.beneficiaryName || 'रक्षा कार्मिक'}`
              : `Beneficiary: ${handoverModalOrder.beneficiaryName || 'Defence Personnel'}`
          }
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setHandoverModalOrder(null)}>
              {isHindi ? 'बंद करें' : 'Dismiss'}
            </Button>
          }
        >
          <div className="handover-form p-2">
            <div className="alert-banner info mb-3">
              <strong>{isHindi ? 'अनिवार्य हैंडओवर सत्यापन:' : 'Mandatory Handover Verification:'}</strong>
              <ul className="mt-1 pl-indent list-bulleted text-sm">
                <li>{isHindi ? 'सेवारत/सेवानिवृत्त कार्मिक का मूल सीएसडी स्मार्ट कार्ड सत्यापित करें।' : 'Verify original CSD Smart Card of the serving/retired personnel.'}</li>
                <li>{isHindi ? 'आधिकारिक सीएसडी परिपत्र के अनुसार शून्य हैंडलिंग/दस्तावेज़ीकरण शुल्क सुनिश्चित करें।' : 'Ensure zero handling/documentation fee is levied as per official CSD circular.'}</li>
                <li>{isHindi ? 'सीएसडी सप्लाई ऑर्डर स्वीकृति के अनुसार चेसिस और इंजन नंबर सत्यापित करें।' : 'Verify chassis and engine numbers against the CSD Supply Order Sanction.'}</li>
              </ul>
            </div>

            <div className="form-group mb-3">
              <label htmlFor="gatepassNotes" className="form-label font-medium">
                {isHindi ? 'डिलीवरी गेटपास नोट्स / टिप्पणियां' : 'Delivery Gatepass Notes / Remarks'}
              </label>
              <textarea
                id="gatepassNotes"
                rows="3"
                className="form-control"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder={isHindi ? 'गेटपास नोट्स, बैटरी/टूल चेकलिस्ट या टिप्पणियां दर्ज करें...' : 'Enter gatepass notes, battery/tool checklist or remarks...'}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => setHandoverModalOrder(null)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                variant="primary"
                onClick={handleMarkDelivered}
                loading={isUpdating}
              >
                {isHindi ? 'हैंडओवर की पुष्टि करें और गेटपास जारी करें' : 'Confirm Handover & Issue Gatepass'}
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Card
        title={isHindi ? 'आवंटित वाहन ऑर्डर' : 'Allocated Vehicle Orders'}
        subtitle={isHindi ? 'डिलीवरी जारी करने की प्रतीक्षा में लाइव शोरूम ऑर्डर' : 'Live showroom orders awaiting delivery release'}
      >
        <DataTable
          columns={columns}
          data={orders}
          loading={isLoading}
          emptyMessage={
            <div className="p-4 text-center">
              <Truck size={40} className="text-muted mb-1 text-center-auto-m" />
              <h3 className="h4 font-bold">{isHindi ? 'कोई सक्रिय सप्लाई ऑर्डर नहीं' : 'No Active Supply Orders'}</h3>
              <p className="text-muted small">
                {isHindi
                  ? 'ग्राहक द्वारा सत्यापित मांग के लिए भुगतान पूरा करने पर, वाहन जारी करने के लिए आधिकारिक सीएसडी सप्लाई ऑर्डर यहां दिखाई देंगे।'
                  : 'Once customer completes payment for a verified demand, official CSD supply orders will populate here for vehicle release.'}
              </p>
            </div>
          }
        />
      </Card>
    </div>
  );
}
