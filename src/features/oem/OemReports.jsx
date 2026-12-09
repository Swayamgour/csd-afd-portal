import React, { useState } from 'react';
import { Download, RefreshCw, Package, Store, FileText, Truck, CheckCircle2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Badge from '../../components/common/Badge.jsx';
import StatCard from '../../components/common/StatCard.jsx';

import { formatCurrency } from '../../utils/formatters.js';
import { useDownloadFileMutation } from '../../redux/api/fileApi.js';
import { useGetOemProductsReportQuery, useGetOemDealersReportQuery, useGetOemDemandsReportQuery, useGetOemOrdersReportQuery } from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function OemReports() {
  const { isHindi } = useTranslation();
  const [downloadFile] = useDownloadFileMutation();
  const [activeTab, setActiveTab] = useState('orders');
  const [isExporting, setIsExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [exportError, setExportError] = useState('');

  const {
    data: ordersReportData,
    isLoading: loadingOrders,
    isFetching: fetchingOrders,
    refetch: refetchOrders,
  } = useGetOemOrdersReportQuery({}, { skip: activeTab !== 'orders' });

  const {
    data: demandsReportData,
    isLoading: loadingDemands,
    isFetching: fetchingDemands,
    refetch: refetchDemands,
  } = useGetOemDemandsReportQuery({}, { skip: activeTab !== 'demands' });

  const {
    data: productsReportData,
    isLoading: loadingProducts,
    isFetching: fetchingProducts,
    refetch: refetchProducts,
  } = useGetOemProductsReportQuery(undefined, { skip: activeTab !== 'products' });

  const {
    data: dealersReportData,
    isLoading: loadingDealers,
    isFetching: fetchingDealers,
    refetch: refetchDealers,
  } = useGetOemDealersReportQuery(undefined, { skip: activeTab !== 'dealers' });

  const handleExportCsv = async (endpoint) => {
    setExportError('');
    setIsExporting(true);
    try {
      await downloadFile({
        url: `/oem/reports/${endpoint}/excel`,
        filename: `oem-${endpoint}-${new Date().toISOString().slice(0, 10)}.csv`,
      }).unwrap();
      setToastMessage(
        isHindi
          ? `आधिकारिक ${endpoint} रिपोर्ट सफलतापूर्वक निर्यात की गई।`
          : `Official ${endpoint} report exported successfully.`
      );
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err) {
      setExportError(err?.data?.message || err.message || (isHindi ? 'रिपोर्ट निर्यात डाउनलोड करने में विफल।' : 'Failed to download report export.'));
    } finally {
      setIsExporting(false);
    }
  };

  // Orders Columns
  const orderColumns = [
    {
      header: isHindi ? 'सप्लाई ऑर्डर सं.' : 'Supply Order No.',
      accessor: 'orderNo',
      render: (r) => <span className="font-semibold text-brand font-mono">{r.orderNo || r._id}</span>,
    },
    {
      header: isHindi ? 'आवंटित शोरूम' : 'Assigned Showroom',
      accessor: 'dealerId',
      render: (r) => r.dealerId?.name || r.dealer || '—',
    },
    {
      header: isHindi ? 'डिपो' : 'Depot',
      accessor: 'depotId',
      render: (r) => r.depotId?.name || '—',
    },
    {
      header: isHindi ? 'चेसिस / VIN' : 'Chassis / VIN',
      accessor: 'delivery',
      render: (r) => (
        <span className="font-mono small">
          {r.delivery?.chassisNo || r.delivery?.trackingNo || '—'}
        </span>
      ),
    },
    {
      header: isHindi ? 'ऑर्डर मूल्य' : 'Order Value',
      accessor: 'amount',
      render: (r) => formatCurrency(r.amount || 0),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  // Demands Columns
  const demandColumns = [
    {
      header: isHindi ? 'मांग संदर्भ' : 'Demand Ref',
      accessor: 'demandNo',
      render: (r) => <span className="font-semibold text-brand font-mono">{r.demandNo || r._id}</span>,
    },
    {
      header: isHindi ? 'उत्पाद मॉडल' : 'Product Model',
      accessor: 'productSnapshot',
      render: (r) => r.productSnapshot?.name || '—',
    },
    {
      header: isHindi ? 'डीलर' : 'Dealer',
      accessor: 'dealerId',
      render: (r) => r.dealerId?.name || '—',
    },
    {
      header: isHindi ? 'राशि' : 'Amount',
      accessor: 'totalAmount',
      render: (r) => formatCurrency(r.totalAmount || 0),
    },
    {
      header: isHindi ? 'भुगतान' : 'Payment',
      accessor: 'paymentStatus',
      render: (r) => r.paymentStatus ? (
        <Badge variant={r.paymentStatus === 'PAID' ? 'success' : 'warning'}>{r.paymentStatus}</Badge>
      ) : '—',
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  // Products Columns
  const productColumns = [
    {
      header: isHindi ? 'वाहन मॉडल' : 'Vehicle Model',
      accessor: 'name',
      render: (r) => <span className="font-medium text-slate-800">{r.name}</span>,
    },
    {
      header: isHindi ? 'SKU / इंडेक्स' : 'SKU / Index',
      accessor: 'sku',
      render: (r) => <span className="font-mono small">{r.indexNo || r.sku || '—'}</span>,
    },
    {
      header: isHindi ? 'श्रेणी' : 'Category',
      accessor: 'categoryId',
      render: (r) => r.categoryId?.name || '—',
    },
    {
      header: isHindi ? 'मूल मूल्य' : 'Basic Price',
      accessor: 'price',
      render: (r) => formatCurrency(r.price || 0),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  // Dealers Columns
  const dealerColumns = [
    {
      header: isHindi ? 'डीलरशिप नाम' : 'Dealership Name',
      accessor: 'name',
      render: (r) => <span className="font-medium text-slate-800">{r.name}</span>,
    },
    {
      header: isHindi ? 'डीलर कोड' : 'Dealer Code',
      accessor: 'code',
      render: (r) => <span className="font-mono small">{r.code}</span>,
    },
    {
      header: isHindi ? 'स्थान' : 'Location',
      accessor: 'city',
      render: (r) => `${r.city || ''}, ${r.state || ''}`,
    },
    {
      header: isHindi ? 'अधिकृत मॉडल' : 'Authorized Models',
      accessor: 'authorizedProductsCount',
      render: (r) => <Badge variant="primary">{isHindi ? `${r.authorizedProductsCount || 0} मॉडल` : `${r.authorizedProductsCount || 0} Models`}</Badge>,
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'active',
      render: (r) => <Badge variant={r.active ? 'success' : 'neutral'}>{r.active ? (isHindi ? 'सक्रिय' : 'Active') : (isHindi ? 'निष्क्रिय' : 'Inactive')}</Badge>,
    },
  ];

  return (
    <div className="oem-reports-page space-y-6">
      <PageHeader
        title={isHindi ? 'OEM पूर्ति एवं उत्पादन रिपोर्ट' : 'OEM Fulfilment & Production Reports'}
        subtitle={isHindi ? 'प्रदर्शन विश्लेषण, डीलरशिप डिस्पैच समय और आधिकारिक ऑडिट निर्यात' : 'Performance analytics, dealership dispatch turnaround, and official audit exports'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'रिपोर्ट एवं MIS' : 'Reports & MIS' },
        ]}
      />

      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover-text-ok cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {exportError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm flex items-center justify-between shadow-sm">
          <span className="font-medium">{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError('')}
            className="text-red-600 hover-text-bad cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Tabs Row */}
      <div className="flex gap-2 border-b pb-2">
        <button
          type="button"
          className={`btn sm ${activeTab === 'orders' ? 'primary' : 'out'}`}
          onClick={() => setActiveTab('orders')}
        >
          <Truck size={15} className="mr-1 inline" /> {isHindi ? 'सप्लाई ऑर्डर रिपोर्ट' : 'Supply Orders Report'}
        </button>
        <button
          type="button"
          className={`btn sm ${activeTab === 'demands' ? 'primary' : 'out'}`}
          onClick={() => setActiveTab('demands')}
        >
          <FileText size={15} className="mr-1 inline" /> {isHindi ? 'मांग पाइपलाइन रिपोर्ट' : 'Demands Pipeline Report'}
        </button>
        <button
          type="button"
          className={`btn sm ${activeTab === 'products' ? 'primary' : 'out'}`}
          onClick={() => setActiveTab('products')}
        >
          <Package size={15} className="mr-1 inline" /> {isHindi ? 'कैटलॉग ऑडिट रिपोर्ट' : 'Lineup Audit Report'}
        </button>
        <button
          type="button"
          className={`btn sm ${activeTab === 'dealers' ? 'primary' : 'out'}`}
          onClick={() => setActiveTab('dealers')}
        >
          <Store size={15} className="mr-1 inline" /> {isHindi ? 'डीलरशिप नेटवर्क रिपोर्ट' : 'Dealership Network Report'}
        </button>
      </div>

      {/* Content depending on active tab */}
      {activeTab === 'orders' && (
        <Card
          title={isHindi ? 'सप्लाई ऑर्डर पूर्ति लॉग' : 'Supply Orders Fulfillment Log'}
          subtitle={isHindi ? 'डिलीवरी प्रगति के साथ OEM को सौंपे गए सभी संस्थागत रक्षा ऑर्डर' : 'All institutional defence orders assigned to OEM with delivery progress'}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                loading={fetchingOrders}
                onClick={refetchOrders}
              >
                {isHindi ? 'सिंक करें' : 'Sync'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                loading={isExporting}
                onClick={() => handleExportCsv('orders')}
              >
                {isHindi ? 'CSV निर्यात करें' : 'Export CSV'}
              </Button>
            </div>
          }
        >
          <DataTable
            columns={orderColumns}
            data={ordersReportData?.items || []}
            loading={loadingOrders}
            emptyTitle={isHindi ? 'रिपोर्ट में कोई ऑर्डर नहीं' : 'No orders in report'}
            emptyText={isHindi ? 'इस रिपोर्टिंग अवधि के लिए कोई सप्लाई ऑर्डर दर्ज नहीं है।' : 'No supply orders recorded for this reporting period.'}
          />
        </Card>
      )}

      {activeTab === 'demands' && (
        <Card
          title={isHindi ? 'रक्षा मांग पाइपलाइन सारांश' : 'Defence Demands Pipeline Summary'}
          subtitle={isHindi ? 'क्षेत्रीय सीएसडी डिपो में स्वीकृत मांग सूचनाएं' : 'Sanctioned demand notices across regional CSD depots'}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                loading={fetchingDemands}
                onClick={refetchDemands}
              >
                {isHindi ? 'सिंक करें' : 'Sync'}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Download}
                loading={isExporting}
                onClick={() => handleExportCsv('demands')}
              >
                {isHindi ? 'CSV निर्यात करें' : 'Export CSV'}
              </Button>
            </div>
          }
        >
          <DataTable
            columns={demandColumns}
            data={demandsReportData?.items || []}
            loading={loadingDemands}
            emptyTitle={isHindi ? 'रिपोर्ट में कोई मांग नहीं' : 'No demands in report'}
            emptyText={isHindi ? 'इस रिपोर्टिंग अवधि के लिए कोई रक्षा मांग दर्ज नहीं है।' : 'No defence demands recorded for this reporting period.'}
          />
        </Card>
      )}

      {activeTab === 'products' && (
        <Card
          title={isHindi ? 'सूचीबद्ध मॉडल कैटलॉग सारांश' : 'Empaneled Model Catalog Summary'}
          subtitle={isHindi ? 'सीएसडी दर अनुबंध के तहत पंजीकृत वाहन मॉडलों का अवलोकन' : 'Overview of registered automobile models under CSD rate contracts'}
          actions={
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={fetchingProducts}
              onClick={refetchProducts}
            >
              {isHindi ? 'सिंक करें' : 'Sync'}
            </Button>
          }
        >
          <div className="kpi-grid mb-3">
            <StatCard
              title={isHindi ? 'कुल मॉडल' : 'Total Models'}
              value={productsReportData?.summary?.total ?? 0}
              subtext={isHindi ? 'कैटलॉग आकार' : 'Catalog Size'}
              variant="default"
            />
            <StatCard
              title={isHindi ? 'सक्रिय अनुबंध' : 'Active Contracts'}
              value={productsReportData?.summary?.active ?? 0}
              subtext={isHindi ? 'प्रकाशित दर अनुबंध' : 'Published Rate Contracts'}
              variant="success"
            />
            <StatCard
              title={isHindi ? 'समीक्षा लंबित' : 'Pending Review'}
              value={productsReportData?.summary?.draft ?? 0}
              subtext={isHindi ? 'सीएसडी समीक्षाधीन' : 'Under CSD Review'}
              variant="warning"
            />
          </div>
          <DataTable
            columns={productColumns}
            data={productsReportData?.products || []}
            loading={loadingProducts}
            emptyTitle={isHindi ? 'कैटलॉग रिपोर्ट में कोई मॉडल नहीं' : 'No models in catalog report'}
          />
        </Card>
      )}

      {activeTab === 'dealers' && (
        <Card
          title={isHindi ? 'अधिकृत डीलरशिप प्रतिनिधित्व' : 'Authorized Dealership Representation'}
          subtitle={isHindi ? 'OEM नेटवर्क के तहत नियुक्त क्षेत्रीय शोरूम' : 'Regional showrooms appointed under OEM network'}
          actions={
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={fetchingDealers}
              onClick={refetchDealers}
            >
              {isHindi ? 'सिंक करें' : 'Sync'}
            </Button>
          }
        >
          <DataTable
            columns={dealerColumns}
            data={dealersReportData?.dealers || []}
            loading={loadingDealers}
            emptyTitle={isHindi ? 'रिपोर्ट में कोई डीलरशिप नहीं' : 'No dealerships in report'}
          />
        </Card>
      )}
    </div>
  );
}
