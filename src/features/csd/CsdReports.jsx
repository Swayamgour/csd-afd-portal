import React, { useState } from 'react';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  useGetDemandsReportQuery,
  useGetOrdersReportQuery,
  useGetPaymentsReportQuery,
} from '../../redux/api/adminApi.js';
import { useGetHelpdeskMisQuery } from '../../redux/api/ticketApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdReports() {
  const { isHindi, locale } = useTranslation();
  const [activeReport, setActiveReport] = useState('demands');

  const {
    data: demandsData,
    isLoading: loadingDemands,
    isFetching: fetchingDemands,
    refetch: refetchDemands,
  } = useGetDemandsReportQuery(undefined, { skip: activeReport !== 'demands' });

  const {
    data: ordersData,
    isLoading: loadingOrders,
    isFetching: fetchingOrders,
    refetch: refetchOrders,
  } = useGetOrdersReportQuery(undefined, { skip: activeReport !== 'orders' });

  const {
    data: paymentsData,
    isLoading: loadingPayments,
    isFetching: fetchingPayments,
    refetch: refetchPayments,
  } = useGetPaymentsReportQuery(undefined, { skip: activeReport !== 'payments' });

  const {
    data: helpdeskData,
    isLoading: loadingHelpdesk,
    isFetching: fetchingHelpdesk,
    refetch: refetchHelpdesk,
  } = useGetHelpdeskMisQuery(undefined, { skip: activeReport !== 'helpdesk' });

  const tabs = [
    { id: 'demands', label: isHindi ? 'AFD मांग मात्रा' : 'AFD Demand Volume', icon: FileSpreadsheet },
    { id: 'orders', label: isHindi ? 'OEM सप्लाई ऑर्डर व डिलीवरी' : 'OEM Supply Orders & Delivery', icon: FileSpreadsheet },
    { id: 'payments', label: isHindi ? 'कोषागार संग्रह व गेटवे' : 'Treasury Collections & Gateways', icon: FileSpreadsheet },
    { id: 'helpdesk', label: isHindi ? 'हेल्पडेस्क SLA प्रदर्शन' : 'Helpdesk SLA Performance', icon: FileSpreadsheet },
  ];

  const handleRefresh = () => {
    if (activeReport === 'demands') refetchDemands();
    else if (activeReport === 'orders') refetchOrders();
    else if (activeReport === 'payments') refetchPayments();
    else if (activeReport === 'helpdesk') refetchHelpdesk();
  };

  const isFetching = fetchingDemands || fetchingOrders || fetchingPayments || fetchingHelpdesk;
  const loading = loadingDemands || loadingOrders || loadingPayments || loadingHelpdesk;

  let reportRows = [];
  let columns = [];

  if (activeReport === 'demands') {
    reportRows = Array.isArray(demandsData) ? demandsData : (Array.isArray(demandsData?.items) ? demandsData.items : []);
    columns = [
      { header: isHindi ? 'मांग सं.' : 'Demand No', accessor: 'demandNo', render: (r) => <span className="font-semibold text-brand">{r.demandNo || r._id}</span> },
      { header: isHindi ? 'लाभार्थी' : 'Beneficiary', accessor: 'beneficiaryId', render: (r) => r.beneficiaryId?.fullName || r.beneficiaryId?.name || (isHindi ? 'आवेदक' : 'Applicant') },
      { header: isHindi ? 'उत्पाद' : 'Product', accessor: 'productSnapshot', render: (r) => r.productSnapshot?.name || (isHindi ? 'AFD उत्पाद' : 'AFD Product') },
      { header: isHindi ? 'डिपो' : 'Depot', accessor: 'depotId', render: (r) => r.depotId?.name || (isHindi ? 'डिपो' : 'Depot') },
      { header: isHindi ? 'कुल राशि' : 'Total Amount', accessor: 'totalAmount', render: (r) => `₹ ${(r.totalAmount || 0).toLocaleString(locale)}` },
      { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    ];
  } else if (activeReport === 'orders') {
    reportRows = Array.isArray(ordersData) ? ordersData : (Array.isArray(ordersData?.items) ? ordersData.items : []);
    columns = [
      { header: isHindi ? 'ऑर्डर सं.' : 'Order No', accessor: 'orderNo', render: (r) => <span className="font-semibold text-brand">{r.orderNo || r._id}</span> },
      { header: isHindi ? 'मॉडल' : 'Item Model', accessor: 'items', render: (r) => r.items?.[0]?.name || (isHindi ? 'AFD उत्पाद' : 'AFD Product') },
      { header: isHindi ? 'डीलरशिप' : 'Dealership', accessor: 'dealerId', render: (r) => r.dealerId?.name || (isHindi ? 'डीलर' : 'Dealer') },
      { header: isHindi ? 'डिपो' : 'Depot', accessor: 'depotId', render: (r) => r.depotId?.name || (isHindi ? 'डिपो' : 'Depot') },
      { header: isHindi ? 'राशि' : 'Amount', accessor: 'amount', render: (r) => `₹ ${(r.amount || 0).toLocaleString(locale)}` },
      { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
    ];
  } else if (activeReport === 'payments') {
    reportRows = Array.isArray(paymentsData) ? paymentsData : (Array.isArray(paymentsData?.items) ? paymentsData.items : []);
    columns = [
      { header: isHindi ? 'भुगतान संदर्भ' : 'Payment Ref', accessor: 'paymentNo', render: (r) => <span className="font-semibold">{r.paymentNo || r._id}</span> },
      { header: isHindi ? 'राशि' : 'Amount', accessor: 'amount', render: (r) => <span className="font-bold text-ink">₹ {(r.amount || 0).toLocaleString(locale)}</span> },
      { header: isHindi ? 'भुगतान विधि' : 'Payment Method', accessor: 'method', render: (r) => r.method || (isHindi ? 'ऑनलाइन गेटवे' : 'Online Gateway') },
      { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
      { header: isHindi ? 'समयरेखा' : 'Timestamp', accessor: 'createdAt', render: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString(locale) : '-' },
    ];
  } else if (activeReport === 'helpdesk') {
    reportRows = Array.isArray(helpdeskData?.commonComplaints) ? helpdeskData.commonComplaints : [];
    columns = [
      { header: isHindi ? 'शिकायत श्रेणी' : 'Grievance Category', accessor: 'category', render: (r) => <span className="font-semibold">{r.category}</span> },
      { header: isHindi ? 'पंजीकृत मामले' : 'Cases Registered', accessor: 'count', render: (r) => <span className="font-bold">{r.count}</span> },
    ];
  }

  return (
    <div className="csd-reports-page">
      <PageHeader
        title={isHindi ? 'सीएसडी राष्ट्रीय निदेशालय MIS एवं नियामक ऑडिट' : 'CSD National Directorate MIS & Regulatory Audit'}
        subtitle={isHindi ? 'लाइव डेटाबेस रजिस्टरों से आधिकारिक परिचालन और वित्तीय समायोजन' : 'Authoritative operational and financial reconciliations from live database registers'}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={handleRefresh}
          >
            {isHindi ? 'रीफ़्रेश करें' : 'Refresh'}
          </Button>
        }
      />

      <Tabs tabs={tabs} activeTab={activeReport} onChange={setActiveReport} />

      <Card
        title={tabs.find((t) => t.id === activeReport)?.label}
        subtitle={isHindi ? 'बैकएंड MongoDB एग्रीगेट्स के साथ सिंक्रनाइज़ लाइव डायनामिक रिपोर्ट' : 'Live dynamic report synchronized with backend MongoDB aggregates'}
      >
        <DataTable columns={columns} data={reportRows} loading={loading} />
      </Card>
    </div>
  );
}
