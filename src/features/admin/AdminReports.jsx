import React, { useState, useMemo } from 'react';
import { FileSpreadsheet, Search, RefreshCw, Building2, Store, Warehouse, Package, Users, CreditCard, Truck, RotateCcw, ShieldAlert, History } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { StatCard } from '../../components/common/StatCard';
import { DataTable } from '../../components/common/DataTable';
import { ExportButton } from '../../components/common/ExportButton';
import Badge from '../../components/common/Badge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useGetDemandsReportQuery, useGetBeneficiariesReportQuery, useGetPaymentsReportQuery, useGetOrdersReportQuery, useGetOemsReportQuery, useGetDealersReportQuery, useGetDepotsReportQuery, useGetUrcsReportQuery, useGetProductsReportQuery, useGetRefundsReportQuery, useGetAuditReportQuery, useGetAuthReportQuery } from '../../redux/api/adminApi';
import Loader from '../../components/common/Loader.jsx';
import { ChartPanel, DonutChart, TrendChart, CHART_COLORS, STATUS_COLORS, groupTotals, lastMonths, monthKey } from '../../components/common/Charts.jsx';
import { useTranslation } from '../../i18n/index.js';

const getReportTabs = (isHindi) => [
  { id: 'demands', label: isHindi ? '1. मांग रिपोर्ट' : '1. Demand Report', icon: FileSpreadsheet },
  { id: 'beneficiaries', label: isHindi ? '2. लाभार्थी रिपोर्ट' : '2. Beneficiary Report', icon: Users },
  { id: 'payments', label: isHindi ? '3. भुगतान रिपोर्ट' : '3. Payment Report', icon: CreditCard },
  { id: 'products', label: isHindi ? '4. उत्पाद रिपोर्ट' : '4. Product Report', icon: Package },
  { id: 'orders', label: isHindi ? '5. आदेश रिपोर्ट' : '5. Order Report', icon: Truck },
  { id: 'oems', label: isHindi ? '6. OEM रिपोर्ट' : '6. OEM Report', icon: Building2 },
  { id: 'dealers', label: isHindi ? '7. डीलर रिपोर्ट' : '7. Dealer Report', icon: Store },
  { id: 'depots', label: isHindi ? '8. डिपो रिपोर्ट' : '8. Depot Report', icon: Warehouse },
  { id: 'urcs', label: isHindi ? '9. यूआरसी रिपोर्ट' : '9. URC Report', icon: Store },
  { id: 'refunds', label: isHindi ? '10. रिफंड रिपोर्ट' : '10. Refund Report', icon: RotateCcw },
  { id: 'audit', label: isHindi ? '11. ऑडिट रिपोर्ट' : '11. Audit Report', icon: ShieldAlert },
  { id: 'auth', label: isHindi ? '12. प्रमाणीकरण रिपोर्ट' : '12. Authentication Report', icon: History },
];

export const AdminReports = () => {
  const { isHindi } = useTranslation();
  const REPORT_TABS = useMemo(() => getReportTabs(isHindi), [isHindi]);
  const [activeReport, setActiveReport] = useState('demands');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const queryParams = useMemo(() => {
    const p = {};
    if (statusFilter) p.status = statusFilter;
    if (startDate) p.startDate = startDate;
    if (endDate) p.endDate = endDate;
    return p;
  }, [statusFilter, startDate, endDate]);

  // Hook invocations per tab (lazy or condition-based)
  const demandsQ = useGetDemandsReportQuery(queryParams, { skip: activeReport !== 'demands' });
  const beneficiariesQ = useGetBeneficiariesReportQuery({ verificationStatus: statusFilter || undefined }, { skip: activeReport !== 'beneficiaries' });
  const paymentsQ = useGetPaymentsReportQuery(queryParams, { skip: activeReport !== 'payments' });
  const productsQ = useGetProductsReportQuery({ status: statusFilter || undefined }, { skip: activeReport !== 'products' });
  const ordersQ = useGetOrdersReportQuery(queryParams, { skip: activeReport !== 'orders' });
  const oemsQ = useGetOemsReportQuery(undefined, { skip: activeReport !== 'oems' });
  const dealersQ = useGetDealersReportQuery(undefined, { skip: activeReport !== 'dealers' });
  const depotsQ = useGetDepotsReportQuery(undefined, { skip: activeReport !== 'depots' });
  const urcsQ = useGetUrcsReportQuery(undefined, { skip: activeReport !== 'urcs' });
  const refundsQ = useGetRefundsReportQuery(queryParams, { skip: activeReport !== 'refunds' });
  const auditQ = useGetAuditReportQuery({ limit: 100, ...queryParams }, { skip: activeReport !== 'audit' });
  const authQ = useGetAuthReportQuery({ limit: 100, ...queryParams }, { skip: activeReport !== 'auth' });

  // Current query resolution
  const currentQuery = useMemo(() => {
    switch (activeReport) {
      case 'demands': return demandsQ;
      case 'beneficiaries': return beneficiariesQ;
      case 'payments': return paymentsQ;
      case 'products': return productsQ;
      case 'orders': return ordersQ;
      case 'oems': return oemsQ;
      case 'dealers': return dealersQ;
      case 'depots': return depotsQ;
      case 'urcs': return urcsQ;
      case 'refunds': return refundsQ;
      case 'audit': return auditQ;
      case 'auth': return authQ;
      default: return demandsQ;
    }
  }, [activeReport, demandsQ, beneficiariesQ, paymentsQ, productsQ, ordersQ, oemsQ, dealersQ, depotsQ, urcsQ, refundsQ, auditQ, authQ]);

  const rawData = useMemo(() => {
    const d = currentQuery.data;
    if (Array.isArray(d)) return d;
    if (Array.isArray(d?.items)) return d.items;
    return [];
  }, [currentQuery.data]);

  // Client search filter
  const filteredData = useMemo(() => {
    if (!search.trim()) return rawData;
    const q = search.toLowerCase();
    return rawData.filter((item) => {
      return Object.values(item).some((val) => {
        if (typeof val === 'string' || typeof val === 'number') {
          return String(val).toLowerCase().includes(q);
        }
        if (val && typeof val === 'object') {
          return Object.values(val).some((sub) => String(sub).toLowerCase().includes(q));
        }
        return false;
      });
    });
  }, [rawData, search]);

  // Dynamic KPI Stats based on current report
  const kpiStats = useMemo(() => {
    const total = filteredData.length;
    switch (activeReport) {
      case 'demands': {
        const approved = filteredData.filter((d) => d.status === 'APPROVED' || d.status === 'SUPPLY_ORDER_ISSUED' || d.status === 'COMPLETED').length;
        const totalVal = filteredData.reduce((acc, d) => acc + (d.totalAmount || 0), 0);
        const processing = filteredData.filter((d) => d.status === 'PROCESSING' || d.status === 'PAYMENT_VERIFIED').length;
        return [
          { title: isHindi ? 'कुल मांगें' : 'Total Demands', value: total, subtitle: isHindi ? 'फ़िल्टर दायरा' : 'Filtered Scope' },
          { title: isHindi ? 'स्वीकृत / निष्पादित' : 'Approved / Executed', value: approved, subtitle: isHindi ? `${total > 0 ? Math.round((approved / total) * 100) : 0}% स्वीकृति दर` : `${total > 0 ? Math.round((approved / total) * 100) : 0}% Sanction Rate` },
          { title: isHindi ? 'सकल इंडेंट मूल्य' : 'Gross Indent Value', value: formatCurrency(totalVal), subtitle: isHindi ? 'कुल इंडेंट पूंजी' : 'Total Indent Capital' },
          { title: isHindi ? 'प्रसंस्करण में' : 'Under Processing', value: processing, subtitle: isHindi ? 'डिपो कार्रवाई आवश्यक' : 'Depot Action Required' },
        ];
      }
      case 'payments': {
        const success = filteredData.filter((p) => p.status === 'SUCCESS').length;
        const totalAmt = filteredData.filter((p) => p.status === 'SUCCESS').reduce((acc, p) => acc + (p.amount || 0), 0);
        return [
          { title: isHindi ? 'कुल लेनदेन' : 'Total Transactions', value: total, subtitle: isHindi ? 'सभी गेटवे और UTR' : 'All Gateways & UTRs' },
          { title: isHindi ? 'निपटान और सत्यापित' : 'Settled & Verified', value: success, subtitle: isHindi ? `${total > 0 ? Math.round((success / total) * 100) : 0}% सफलता दर` : `${total > 0 ? Math.round((success / total) * 100) : 0}% Success Rate` },
          { title: isHindi ? 'प्राप्त राजस्व' : 'Realized Revenue', value: formatCurrency(totalAmt), subtitle: isHindi ? 'शुद्ध सीएसडी ट्रेजरी संग्रह' : 'Net CSD Treasury Collections' },
          { title: isHindi ? 'निपटान लंबित' : 'Pending Settlement', value: total - success, subtitle: isHindi ? 'मिलान आवश्यक' : 'Reconciliation Needed' },
        ];
      }
      case 'orders': {
        const completed = filteredData.filter((o) => o.status === 'COMPLETED' || o.status === 'DELIVERED').length;
        const totalVal = filteredData.reduce((acc, o) => acc + (o.amount || o.totalAmount || 0), 0);
        return [
          { title: isHindi ? 'जारी आपूर्ति आदेश' : 'Supply Orders Issued', value: total, subtitle: isHindi ? 'अधिकृत आदेश' : 'Authorized Orders' },
          { title: isHindi ? 'डिलीवर / पूर्ण' : 'Delivered / Completed', value: completed, subtitle: isHindi ? `${total > 0 ? Math.round((completed / total) * 100) : 0}% डिलीवरी दर` : `${total > 0 ? Math.round((completed / total) * 100) : 0}% Delivery Rate` },
          { title: isHindi ? 'कुल आदेश मूल्य' : 'Total Order Value', value: formatCurrency(totalVal), subtitle: isHindi ? 'खरीद मात्रा' : 'Procurement Volume' },
          { title: isHindi ? 'मार्गस्थ / लंबित' : 'In Transit / Pending', value: total - completed, subtitle: isHindi ? 'यूआरसी / डीलर अभिरक्षा' : 'URC / Dealer Custody' },
        ];
      }
      case 'beneficiaries': {
        const verified = filteredData.filter((b) => b.verificationStatus === 'APPROVED' || b.verificationStatus === 'VERIFIED').length;
        const pending = filteredData.filter((b) => b.verificationStatus === 'PENDING').length;
        return [
          { title: isHindi ? 'कुल लाभार्थी' : 'Total Beneficiaries', value: total, subtitle: isHindi ? 'रक्षा कार्मिक' : 'Defence Personnel' },
          { title: isHindi ? 'सत्यापित प्रोफ़ाइल' : 'Verified Profiles', value: verified, subtitle: isHindi ? 'मांगों के लिए अधिकृत' : 'Authorized for Indents' },
          { title: isHindi ? 'अनुमोदन लंबित' : 'Pending Approval', value: pending, subtitle: isHindi ? 'सीएस निदेशक कतार' : 'CS Director Queue' },
          { title: isHindi ? 'अस्वीकृत / रोके गए' : 'Rejection / Hold', value: total - verified - pending, subtitle: isHindi ? 'स्पष्टीकरण आवश्यक' : 'Clarification Needed' },
        ];
      }
      default:
        return [
          { title: isHindi ? 'कुल रिकॉर्ड' : 'Total Records', value: total, subtitle: isHindi ? 'वर्तमान फ़िल्टर' : 'Current Filter' },
          { title: isHindi ? 'सक्रिय इकाइयाँ' : 'Active Entities', value: filteredData.filter((x) => x.active !== false && x.status !== 'INACTIVE').length, subtitle: isHindi ? 'परिचालन' : 'Operational' },
          { title: isHindi ? 'स्थिति' : 'Status', value: isHindi ? 'लाइव सिस्टम डेटा' : 'Live System Data', subtitle: 'MongoDB' },
          { title: isHindi ? 'ऑडिट सत्यापन' : 'Audit Verification', value: isHindi ? 'अनुपालक' : 'Compliant', subtitle: isHindi ? 'रक्षा मंत्रालय' : 'Ministry of Defence' },
        ];
    }
  }, [filteredData, activeReport, isHindi]);

  // Table Columns per Report
  const columns = useMemo(() => {
    switch (activeReport) {
      case 'demands':
        return [
          { header: isHindi ? 'मांग सं.' : 'Demand No', accessor: 'demandNo', render: (d) => <span className="font-mono font-bold text-brand">{d.demandNo}</span> },
          { header: isHindi ? 'लाभार्थी' : 'Beneficiary', accessor: 'beneficiaryId', render: (d) => <div><div className="font-semibold text-ink">{d.beneficiaryId?.name || 'N/A'}</div><div className="text-xs text-muted font-mono">{d.beneficiaryId?.serviceNumber || ''} {d.beneficiaryId?.rank ? `(${d.beneficiaryId.rank})` : ''}</div></div> },
          { header: isHindi ? 'मांगित उत्पाद' : 'Product Indented', accessor: 'productSnapshot', render: (d) => <div><div className="font-medium text-ink">{d.productSnapshot?.name || 'N/A'}</div><div className="text-xs text-muted font-mono">{d.productSnapshot?.indexNo || d.productSnapshot?.sku || ''}</div></div> },
          { header: isHindi ? 'वाणिज्यिक डीलर' : 'Commercial Dealer', accessor: 'dealerId', render: (d) => <span className="text-xs font-medium text-slate-700">{d.dealerId?.name || 'N/A'}</span> },
          { header: isHindi ? 'डिपो एवं यूआरसी' : 'Depot & URC', accessor: 'depotId', render: (d) => <div className="text-xs"><div><strong>{isHindi ? 'डिपो:' : 'Depot:'}</strong> {d.depotId?.name || 'N/A'}</div><div className="text-muted"><strong>{isHindi ? 'यूआरसी:' : 'URC:'}</strong> {d.urcId?.name || 'N/A'}</div></div> },
          { header: isHindi ? 'मांगित राशि' : 'Indented Amount', accessor: 'totalAmount', render: (d) => <span className="font-bold font-mono text-ink">{formatCurrency(d.totalAmount)}</span> },
          { header: isHindi ? 'भुगतान' : 'Payment', accessor: 'paymentStatus', render: (d) => <Badge variant={d.paymentStatus === 'PAID' ? 'success' : d.paymentStatus === 'PENDING' ? 'warning' : 'neutral'}>{d.paymentStatus}</Badge> },
          { header: isHindi ? 'मांग स्थिति' : 'Demand Status', accessor: 'status', render: (d) => <Badge variant={d.status === 'COMPLETED' ? 'success' : d.status === 'APPROVED' ? 'brand' : d.status === 'REJECTED' ? 'danger' : 'warning'}>{d.status}</Badge> },
          { header: isHindi ? 'दिनांक' : 'Date', accessor: 'createdAt', render: (d) => <span className="text-xs text-muted font-mono">{formatDate(d.createdAt)}</span> },
        ];

      case 'beneficiaries':
        return [
          { header: isHindi ? 'सेवा सं.' : 'Service No', accessor: 'serviceNumber', render: (b) => <span className="font-mono font-bold text-brand">{b.serviceNumber}</span> },
          { header: isHindi ? 'पूरा नाम एवं रैंक' : 'Full Name & Rank', accessor: 'name', render: (b) => <div><div className="font-semibold text-ink">{b.name}</div><div className="text-xs text-muted">{b.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces')}</div></div> },
          { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category', render: (b) => <Badge variant="outline">{b.category || 'DEFENCE'}</Badge> },
          { header: isHindi ? 'वेतन स्तर' : 'Pay Level', accessor: 'payLevel', render: (b) => <span className="font-mono font-semibold">{isHindi ? 'स्तर' : 'Level'} {b.payLevel || 'N/A'}</span> },
          { header: isHindi ? 'सत्यापन स्थिति' : 'Verification Status', accessor: 'verificationStatus', render: (b) => <Badge variant={b.verificationStatus === 'APPROVED' ? 'success' : b.verificationStatus === 'PENDING' ? 'warning' : 'danger'}>{b.verificationStatus}</Badge> },
          { header: isHindi ? 'पंजीकरण दिनांक' : 'Registered On', accessor: 'createdAt', render: (b) => <span className="text-xs text-muted font-mono">{formatDate(b.createdAt)}</span> },
        ];

      case 'payments':
        return [
          { header: isHindi ? 'लेनदेन / UTR' : 'Txn / UTR', accessor: 'utr', render: (p) => <span className="font-mono font-bold text-ink">{p.utr || p.gatewayPaymentId || p._id?.slice(-8)}</span> },
          { header: isHindi ? 'मांग संदर्भ' : 'Demand Reference', accessor: 'demandId', render: (p) => <span className="font-mono font-semibold text-brand">{p.demandId?.demandNo || 'N/A'}</span> },
          { header: isHindi ? 'माध्यम' : 'Method', accessor: 'method', render: (p) => <span className="badge-pill badge-outline badge-sm uppercase">{p.method || 'GATEWAY'}</span> },
          { header: isHindi ? 'निपटान राशि' : 'Settled Amount', accessor: 'amount', render: (p) => <span className="font-bold font-mono text-green-700">{formatCurrency(p.amount)}</span> },
          { header: isHindi ? 'गेटवे स्थिति' : 'Gateway Status', accessor: 'status', render: (p) => <Badge variant={p.status === 'SUCCESS' ? 'success' : p.status === 'PENDING' ? 'warning' : 'danger'}>{p.status}</Badge> },
          { header: isHindi ? 'समय-मुहर' : 'Timestamp', accessor: 'createdAt', render: (p) => <span className="text-xs text-muted font-mono">{formatDate(p.createdAt)}</span> },
        ];

      case 'products':
        return [
          { header: isHindi ? 'इंडेक्स / SKU' : 'Index / SKU', accessor: 'sku', render: (p) => <span className="font-mono font-bold text-brand">{p.indexNo || p.sku}</span> },
          { header: isHindi ? 'उत्पाद विवरण' : 'Product Description', accessor: 'name', render: (p) => <div><div className="font-semibold text-ink">{p.name}</div><div className="text-xs text-muted">{p.variant ? `${isHindi ? 'संस्करण:' : 'Variant:'} ${p.variant}` : ''}</div></div> },
          { header: isHindi ? 'श्रेणी एवं OEM' : 'Category & OEM', accessor: 'categoryId', render: (p) => <div className="text-xs"><div><strong>OEM:</strong> {p.oemId?.name || 'N/A'}</div><div className="text-muted"><strong>{isHindi ? 'श्रेणी:' : 'Cat:'}</strong> {p.categoryId?.name || p.afdType || 'AFD-I'}</div></div> },
          { header: isHindi ? 'MRP (सिविल)' : 'MRP (Civil)', accessor: 'mrp', render: (p) => <span className="text-xs line-through text-muted">{formatCurrency(p.mrp)}</span> },
          { header: isHindi ? 'ग्राहक मूल्य' : 'Price To Customer', accessor: 'priceToCustomer', render: (p) => <span className="font-bold font-mono text-green-700">{formatCurrency(p.priceToCustomer || p.price)}</span> },
          { header: isHindi ? 'कैटलॉग स्थिति' : 'Catalogue Status', accessor: 'status', render: (p) => <Badge variant={p.status === 'ACTIVE' ? 'success' : 'neutral'}>{p.status}</Badge> },
        ];

      case 'orders':
        return [
          { header: isHindi ? 'आपूर्ति आदेश सं.' : 'Supply Order No', accessor: 'orderNo', render: (o) => <span className="font-mono font-bold text-brand">{o.orderNo}</span> },
          { header: isHindi ? 'मांग सं.' : 'Demand No', accessor: 'demandId', render: (o) => <span className="font-mono font-medium">{o.demandId?.demandNo || 'N/A'}</span> },
          { header: isHindi ? 'वाणिज्यिक डीलर' : 'Commercial Dealer', accessor: 'dealerId', render: (o) => <span className="text-xs font-semibold">{o.dealerId?.name || 'N/A'}</span> },
          { header: isHindi ? 'डिपो एवं यूआरसी सुपुर्दगी' : 'Depot & URC Handover', accessor: 'depotId', render: (o) => <div className="text-xs"><div>{o.depotId?.name || 'N/A'}</div><div className="text-muted">{o.urcId?.name || ''}</div></div> },
          { header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Value', accessor: 'amount', render: (o) => <span className="font-bold font-mono text-ink">{formatCurrency(o.amount || o.totalAmount)}</span> },
          { header: isHindi ? 'आदेश स्थिति' : 'Order Status', accessor: 'status', render: (o) => <Badge variant={o.status === 'COMPLETED' ? 'success' : o.status === 'SUPPLY_ORDER_ISSUED' ? 'brand' : 'warning'}>{o.status}</Badge> },
          { header: isHindi ? 'जारी दिनांक' : 'Issue Date', accessor: 'createdAt', render: (o) => <span className="text-xs text-muted font-mono">{formatDate(o.createdAt)}</span> },
        ];

      case 'oems':
        return [
          { header: isHindi ? 'OEM कोड' : 'OEM Code', accessor: 'code', render: (o) => <span className="font-mono font-bold text-brand">{o.code}</span> },
          { header: isHindi ? 'निर्माता का नाम' : 'Manufacturer Name', accessor: 'name', render: (o) => <strong>{o.name}</strong> },
          { header: isHindi ? 'संपर्क व्यक्ति' : 'Contact Person', accessor: 'person', render: (o) => <div className="text-xs"><div>{o.person}</div><div className="text-muted">{o.email || o.phone}</div></div> },
          { header: isHindi ? 'मुख्यालय' : 'Headquarters', accessor: 'city', render: (o) => `${o.city || ''}, ${o.state || ''}` },
          { header: isHindi ? 'सक्रिय स्थिति' : 'Active Status', accessor: 'active', render: (o) => <Badge variant={o.active ? 'success' : 'neutral'}>{o.active ? 'ACTIVE' : 'INACTIVE'}</Badge> },
        ];

      case 'dealers':
        return [
          { header: isHindi ? 'डीलर कोड' : 'Dealer Code', accessor: 'code', render: (d) => <span className="font-mono font-bold text-brand">{d.code}</span> },
          { header: isHindi ? 'शोरूम का नाम' : 'Showroom Name', accessor: 'name', render: (d) => <strong>{d.name}</strong> },
          { header: isHindi ? 'मूल OEM' : 'Parent OEM', accessor: 'oemId', render: (d) => <span className="badge-pill badge-outline badge-sm font-semibold">{d.oemId?.name || 'N/A'}</span> },
          { header: isHindi ? 'स्थान' : 'Location', accessor: 'city', render: (d) => `${d.city || ''}, ${d.state || ''}` },
          { header: isHindi ? 'संपर्क विवरण' : 'Contact Details', accessor: 'phone', render: (d) => <span className="text-xs font-mono">{d.phone || d.email || 'N/A'}</span> },
          { header: isHindi ? 'प्राधिकरण' : 'Authorization', accessor: 'active', render: (d) => <Badge variant={d.active ? 'success' : 'neutral'}>{d.active ? 'AUTHORIZED' : 'SUSPENDED'}</Badge> },
        ];

      case 'depots':
        return [
          { header: isHindi ? 'डिपो कोड' : 'Depot Code', accessor: 'code', render: (d) => <span className="font-mono font-bold text-brand">{d.code}</span> },
          { header: isHindi ? 'डिपो कमांड नोड' : 'Depot Command Node', accessor: 'name', render: (d) => <strong>{d.name}</strong> },
          { header: isHindi ? 'स्थान / राज्य' : 'Location / State', accessor: 'state', render: (d) => `${d.city || ''}, ${d.state || ''}` },
          { header: isHindi ? 'नोडल संपर्क' : 'Nodal Contact', accessor: 'contactPerson', render: (d) => <span className="text-xs">{d.contactPerson || d.phone || (isHindi ? 'डिपो मुख्यालय' : 'Depot HQ')}</span> },
          { header: isHindi ? 'परिचालन स्थिति' : 'Operational Status', accessor: 'active', render: (d) => <Badge variant={d.active ? 'success' : 'neutral'}>{d.active ? 'OPERATIONAL' : 'INACTIVE'}</Badge> },
        ];

      case 'urcs':
        return [
          { header: isHindi ? 'यूआरसी कोड' : 'URC Code', accessor: 'code', render: (u) => <span className="font-mono font-bold text-brand">{u.code}</span> },
          { header: isHindi ? 'यूआरसी कैंटीन का नाम' : 'URC Canteen Name', accessor: 'name', render: (u) => <strong>{u.name}</strong> },
          { header: isHindi ? 'मूल डिपो लिंक' : 'Parent Depot Link', accessor: 'depotId', render: (u) => <span className="font-semibold text-brand text-xs">{u.depotId?.name || 'N/A'}</span> },
          { header: isHindi ? 'स्टेशन / स्टेशन मुख्यालय' : 'Station / Station HQ', accessor: 'city', render: (u) => `${u.city || ''}, ${u.state || ''}` },
          { header: isHindi ? 'स्थिति' : 'Status', accessor: 'active', render: (u) => <Badge variant={u.active ? 'success' : 'neutral'}>{u.active ? 'ACTIVE' : 'INACTIVE'}</Badge> },
        ];

      case 'refunds':
        return [
          { header: isHindi ? 'रिफंड सं.' : 'Refund No', accessor: 'refundNo', render: (r) => <span className="font-mono font-bold text-brand">{r.refundNo}</span> },
          { header: isHindi ? 'मांग संदर्भ' : 'Demand Reference', accessor: 'paymentId', render: (r) => <span className="font-mono font-semibold">{r.paymentId?.demandId?.demandNo || 'N/A'}</span> },
          { header: isHindi ? 'रिफंड राशि' : 'Refund Amount', accessor: 'amount', render: (r) => <span className="font-bold font-mono text-ink">{formatCurrency(r.amount)}</span> },
          { header: isHindi ? 'वापसी का कारण' : 'Reason For Reversal', accessor: 'reason', render: (r) => <span className="text-xs text-slate-700">{r.reason || (isHindi ? 'आदेश रद्दीकरण' : 'Order Cancellation')}</span> },
          { header: isHindi ? 'स्थिति' : 'Status', accessor: 'status', render: (r) => <Badge variant={r.status === 'SUCCESS' ? 'success' : r.status === 'REQUESTED' ? 'warning' : 'danger'}>{r.status}</Badge> },
          { header: isHindi ? 'दिनांक' : 'Date', accessor: 'createdAt', render: (r) => <span className="text-xs text-muted font-mono">{formatDate(r.createdAt)}</span> },
        ];

      case 'audit':
        return [
          { header: isHindi ? 'समय-मुहर' : 'Timestamp', accessor: 'timestamp', render: (a) => <span className="text-xs font-mono">{formatDate(a.timestamp)}</span> },
          { header: isHindi ? 'कर्ता एवं भूमिका' : 'Actor & Role', accessor: 'userName', render: (a) => <div><div className="font-semibold text-xs">{a.userName || (isHindi ? 'सिस्टम' : 'System')}</div><div className="text-tiny text-muted font-mono">{a.role}</div></div> },
          { header: isHindi ? 'निष्पादित कार्रवाई' : 'Action Executed', accessor: 'action', render: (a) => <span className="badge-pill badge-primary badge-sm font-mono">{a.action}</span> },
          { header: isHindi ? 'मॉड्यूल एवं इकाई' : 'Module & Entity', accessor: 'module', render: (a) => <span className="text-xs font-medium">{a.module} / {a.entityType}</span> },
          { header: isHindi ? 'क्लाइंट IP' : 'Client IP', accessor: 'ip', render: (a) => <span className="font-mono text-xs text-muted">{a.ip || '127.0.0.1'}</span> },
        ];

      case 'auth':
        return [
          { header: isHindi ? 'समय-मुहर' : 'Timestamp', accessor: 'at', render: (l) => <span className="text-xs font-mono">{formatDate(l.at)}</span> },
          { header: isHindi ? 'खाता / सेवा सं.' : 'Account / Service No', accessor: 'identifier', render: (l) => <span className="font-mono font-bold text-brand">{l.identifier}</span> },
          { header: isHindi ? 'प्रमाणीकरण घटना' : 'Auth Event', accessor: 'event', render: (l) => <Badge variant={l.event === 'LOGIN' ? 'brand' : 'outline'}>{l.event}</Badge> },
          { header: isHindi ? 'प्रमाणीकरण परिणाम' : 'Authentication Outcome', accessor: 'success', render: (l) => <Badge variant={l.success ? 'success' : 'danger'}>{l.success ? 'SUCCESS' : 'FAILED'}</Badge> },
          { header: isHindi ? 'क्लाइंट मशीन एवं IP' : 'Client Machine & IP', accessor: 'ip', render: (l) => <div className="text-xs font-mono"><div>{l.ip}</div><div className="text-tiny text-muted">{l.browser || l.device || ''}</div></div> },
        ];

      default:
        return [];
    }
  }, [activeReport, isHindi]);

  const activeTabObj = REPORT_TABS.find((t) => t.id === activeReport);

  // Snapshot charts for the report that is currently open
  const snapshot = useMemo(() => {
    const cfg = {
      demands: { label: (r) => r.status, date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार मांगें' : 'Demands by status' },
      payments: { label: (r) => r.status, date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार भुगतान' : 'Payments by status' },
      orders: { label: (r) => r.status, date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार आदेश' : 'Orders by status' },
      refunds: { label: (r) => r.status, date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार रिफंड' : 'Refunds by status' },
      products: { label: (r) => r.status || (r.active === false ? 'INACTIVE' : 'ACTIVE'), date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार उत्पाद' : 'Products by status' },
      beneficiaries: { label: (r) => r.verificationStatus || 'PENDING', date: (r) => r.createdAt, title: isHindi ? 'सत्यापन के अनुसार लाभार्थी' : 'Beneficiaries by verification' },
      oems: { label: (r) => (r.active === false ? 'INACTIVE' : 'ACTIVE'), date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार OEM' : 'OEMs by status' },
      dealers: { label: (r) => (r.active === false ? 'INACTIVE' : 'ACTIVE'), date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार डीलर' : 'Dealers by status' },
      depots: { label: (r) => (r.active === false ? 'INACTIVE' : 'ACTIVE'), date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार डिपो' : 'Depots by status' },
      urcs: { label: (r) => (r.active === false ? 'INACTIVE' : 'ACTIVE'), date: (r) => r.createdAt, title: isHindi ? 'स्थिति के अनुसार यूआरसी' : 'URCs by status' },
      audit: { label: (r) => r.module || 'OTHER', date: (r) => r.timestamp, title: isHindi ? 'मॉड्यूल के अनुसार ऑडिट घटनाएं' : 'Audit events by module' },
      auth: { label: (r) => (r.success ? 'SUCCESS' : 'FAILED'), date: (r) => r.at, title: isHindi ? 'प्रमाणीकरण परिणाम' : 'Authentication outcomes' },
    }[activeReport];
    if (!cfg || filteredData.length === 0) return null;

    const TONE = {
      SUCCESS: STATUS_COLORS.success, VERIFIED: STATUS_COLORS.success, APPROVED: STATUS_COLORS.success, COMPLETED: '#0b7a45',
      DELIVERED: STATUS_COLORS.success, ACTIVE: STATUS_COLORS.success, PAID: STATUS_COLORS.success,
      PENDING: STATUS_COLORS.warning, PAYMENT_PENDING: STATUS_COLORS.warning, REQUESTED: STATUS_COLORS.warning, PLACED: STATUS_COLORS.info, CREATED: STATUS_COLORS.info,
      PROCESSING: '#8b5cf6', SUPPLY_ORDER_ISSUED: STATUS_COLORS.brand,
      FAILED: STATUS_COLORS.danger, REJECTED: STATUS_COLORS.danger, CANCELLED: '#b42318', INACTIVE: STATUS_COLORS.neutral, EXPIRED: STATUS_COLORS.neutral,
    };
    const rows = groupTotals(filteredData, (r) => String(cfg.label(r) || 'UNKNOWN').toUpperCase()).slice(0, 8);
    const donut = rows.map((r, i) => ({
      label: r.label.replace(/_/g, ' ').toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase()),
      value: r.value,
      color: TONE[r.label] || CHART_COLORS[i % CHART_COLORS.length],
    }));

    const months = lastMonths(6);
    const counts = months.map(() => 0);
    filteredData.forEach((r) => {
      const idx = months.findIndex((m) => m.key === monthKey(cfg.date(r)));
      if (idx >= 0) counts[idx] += 1;
    });

    return { title: cfg.title, donut, months, counts };
  }, [filteredData, activeReport, isHindi]);

  return (
    <div className="admin-reports-page space-y-6">
      <PageHeader
        title={isHindi ? 'एडमिन एवं सीएसडी-मुख्यालय प्रबंधन सूचना प्रणाली (MIS)' : 'Admin & CSD-HO Management Information System (MIS)'}
        subtitle={isHindi ? 'डायनामिक एंटरप्राइज़ रिपोर्ट्स, परिचालन थ्रूपुट, ट्रेजरी रिकॉर्ड्स और नियामक ऑडिट अनुपालन।' : 'Dynamic enterprise reports, operational throughput, treasury records, and regulatory audit compliance.'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'MIS रिपोर्ट्स' : 'MIS Reports' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <ExportButton
              filename={`CSD_AFD_${activeReport.toUpperCase()}_REPORT_${new Date().toISOString().slice(0, 10)}`}
              data={filteredData}
              label={`${isHindi ? 'निर्यात करें' : 'Export'} ${activeTabObj?.label.replace(/^\d+\.\s*/, '')} (CSV)`}
            />
          </div>
        }
      />

      {/* Report tab navigation (wraps on small screens - no sideways scrolling) */}
      <div className="rep-tabs" role="tablist" aria-label={isHindi ? 'रिपोर्ट प्रकार' : 'Report type'}>
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveReport(tab.id);
                setStatusFilter('');
              }}
              className={`rep-tab ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tab.label.replace(/^\d+\.\s*/, '')}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic KPI Strip for Current Report */}
      <div className="kpi-grid">
        {kpiStats.map((stat, i) => (
          <StatCard
            key={i}
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
          />
        ))}
      </div>

      {/* Snapshot charts */}
      {!currentQuery.isLoading && snapshot && (
        <div className="dash-grid cols-1-2">
          <ChartPanel title={snapshot.title} subtitle={isHindi ? 'वर्तमान में प्रदर्शित रिकॉर्ड के आधार पर' : 'Based on the records currently shown'}>
            <DonutChart data={snapshot.donut} centerLabel={isHindi ? 'रिकॉर्ड' : 'Records'} />
          </ChartPanel>
          <ChartPanel title={isHindi ? 'पिछले 6 महीनों के रिकॉर्ड' : 'Records over the last 6 months'} subtitle={isHindi ? 'वर्तमान रिपोर्ट के लिए मासिक मात्रा' : 'Monthly volume for the current report'}>
            <TrendChart
              labels={snapshot.months.map((m) => m.label)}
              series={[{ name: isHindi ? 'रिकॉर्ड' : 'Records', values: snapshot.counts, color: '#1a3f8f' }]}
              height={230}
              emptyMessage={isHindi ? 'पिछले 6 महीनों में कोई दिनांकित रिकॉर्ड नहीं' : 'No dated records in the last 6 months'}
            />
          </ChartPanel>
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card>
        <div className="filter-bar">
          <label className="filter-field filter-grow">
            <span className="filter-label">{isHindi ? 'खोजें' : 'Search'}</span>
            <span className="filter-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="text"
                placeholder={`${isHindi ? 'खोजें:' : 'Search in'} ${activeTabObj?.label.replace(/^\d+\.\s*/, '')}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-control"
              />
            </span>
          </label>

            {['demands', 'beneficiaries', 'payments', 'products', 'orders', 'refunds'].includes(activeReport) && (
              <label className="filter-field">
                <span className="filter-label">{isHindi ? 'स्थिति' : 'Status'}</span>
                <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-control"
              >
                <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
                {activeReport === 'demands' && (
                  <>
                    <option value="CREATED">{isHindi ? 'निर्मित (Created)' : 'Created'}</option>
                    <option value="PROCESSING">{isHindi ? 'प्रक्रियाधीन (Processing)' : 'Processing'}</option>
                    <option value="PAYMENT_VERIFIED">{isHindi ? 'भुगतान सत्यापित' : 'Payment Verified'}</option>
                    <option value="APPROVED">{isHindi ? 'स्वीकृत (Approved)' : 'Approved'}</option>
                    <option value="SUPPLY_ORDER_ISSUED">{isHindi ? 'आपूर्ति आदेश जारी' : 'Supply Order Issued'}</option>
                    <option value="COMPLETED">{isHindi ? 'पूर्ण (Completed)' : 'Completed'}</option>
                    <option value="REJECTED">{isHindi ? 'अस्वीकृत (Rejected)' : 'Rejected'}</option>
                  </>
                )}
                {activeReport === 'beneficiaries' && (
                  <>
                    <option value="PENDING">{isHindi ? 'सत्यापन लंबित' : 'Pending Verification'}</option>
                    <option value="APPROVED">{isHindi ? 'स्वीकृत / सत्यापित' : 'Approved / Verified'}</option>
                    <option value="REJECTED">{isHindi ? 'अस्वीकृत (Rejected)' : 'Rejected'}</option>
                  </>
                )}
                {activeReport === 'payments' && (
                  <>
                    <option value="SUCCESS">{isHindi ? 'सफल / प्राप्त' : 'Success / Realized'}</option>
                    <option value="PENDING">{isHindi ? 'लंबित / प्रसंस्करण' : 'Pending / Processing'}</option>
                    <option value="FAILED">{isHindi ? 'विफल (Failed)' : 'Failed'}</option>
                  </>
                )}
                {activeReport === 'products' && (
                  <>
                    <option value="ACTIVE">{isHindi ? 'कैटलॉग में सक्रिय' : 'Active in Catalogue'}</option>
                    <option value="INACTIVE">{isHindi ? 'निष्क्रिय (Inactive)' : 'Inactive'}</option>
                  </>
                )}
                {activeReport === 'orders' && (
                  <>
                    <option value="PLACED">{isHindi ? 'दर्ज (Placed)' : 'Placed'}</option>
                    <option value="SUPPLY_ORDER_ISSUED">{isHindi ? 'आपूर्ति आदेश जारी' : 'Supply Order Issued'}</option>
                    <option value="DELIVERED">{isHindi ? 'डिलीवर (Delivered)' : 'Delivered'}</option>
                    <option value="COMPLETED">{isHindi ? 'पूर्ण (Completed)' : 'Completed'}</option>
                  </>
                )}
                {activeReport === 'refunds' && (
                  <>
                    <option value="REQUESTED">{isHindi ? 'अनुरोधित (Requested)' : 'Requested'}</option>
                    <option value="SUCCESS">{isHindi ? 'संसाधित (Processed)' : 'Processed'}</option>
                    <option value="FAILED">{isHindi ? 'विफल (Failed)' : 'Failed'}</option>
                  </>
                )}
              </select>
              </label>
            )}

            {['demands', 'payments', 'orders', 'refunds', 'audit', 'auth'].includes(activeReport) && (
              <>
                <label className="filter-field">
                  <span className="filter-label">{isHindi ? 'दिनांक से' : 'From date'}</span>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="form-control" />
                </label>
                <label className="filter-field">
                  <span className="filter-label">{isHindi ? 'दिनांक तक' : 'To date'}</span>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="form-control" />
                </label>
              </>
            )}

            {(statusFilter || startDate || endDate || search) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setStartDate('');
                  setEndDate('');
                  setSearch('');
                }}
                className="filter-reset"
              >
                {isHindi ? 'फ़िल्टर रीसेट करें' : 'Reset filters'}
              </button>
            )}
        </div>
      </Card>

      {/* Main Dynamic Data Table */}
      <Card
        title={`${activeTabObj?.label.replace(/^\d+\.\s*/, '')} ${isHindi ? 'डेटा रिकॉर्ड्स' : 'Data Records'}`}
        subtitle={isHindi ? `डेटाबेस से प्राप्त ${filteredData.length} रिकॉर्ड दिख रहे हैं` : `Displaying ${filteredData.length} records retrieved from database`}
      >
        {currentQuery.isLoading ? (
          <Loader label={isHindi ? 'लाइव रिपोर्ट रिकॉर्ड संकलित हो रहे हैं' : 'Aggregating live report records'} />
        ) : currentQuery.isError ? (
          <div className="p-8 text-center text-rose-600 bg-rose-50 rounded-xl border border-rose-200">
            <p className="font-semibold text-sm">{isHindi ? 'सर्वर से रिपोर्ट डेटा लोड करने में असमर्थ।' : 'Unable to load report data from server.'}</p>
            <p className="text-xs text-rose-500 mt-1">{currentQuery.error?.data?.message || (isHindi ? 'सर्वर संचार त्रुटि' : 'Server communication error')}</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileSpreadsheet className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm text-slate-600">{isHindi ? 'मानदंडों से मेल खाने वाला कोई रिकॉर्ड नहीं मिला' : 'No records found matching criteria'}</p>
            <p className="text-xs text-slate-400 mt-1">{isHindi ? 'अपने फ़िल्टर या दिनांक सीमा को समायोजित करके देखें' : 'Try adjusting your filters or date range'}</p>
          </div>
        ) : (
          <DataTable columns={columns} data={filteredData} />
        )}
      </Card>
    </div>
  );
};

export default AdminReports;
