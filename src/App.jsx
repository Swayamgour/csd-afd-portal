import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { AppShell } from './layouts/AppShell.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { RoleRoute } from './routes/RoleRoute.jsx';
import { ROLES } from './permissions/roles.js';
import Loader from './components/common/Loader.jsx';


// Public Storefront Pages (100% Preserved)
const Home = lazy(() => import('./pages/Home.jsx'));
const Products = lazy(() => import('./pages/Products.jsx'));
const ProductDetails = lazy(() => import('./pages/ProductDetails.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const Compare = lazy(() => import('./pages/Compare.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Info = lazy(() => import('./pages/Info.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const CheckoutSuccess = lazy(() => import('./pages/CheckoutSuccess.jsx'));
const Demands = lazy(() => import('./pages/Demands.jsx'));
const ResubmitDemand = lazy(() => import('./pages/ResubmitDemand.jsx'));
const DemandDetail = lazy(() => import('./pages/DemandDetail.jsx'));
const DigiLockerCallback = lazy(() => import('./features/auth/DigiLockerCallback.jsx'));
const EntityLockerCallback = lazy(() => import('./features/auth/EntityLockerCallback.jsx'));
const PaymentResult = lazy(() => import('./features/payment/PaymentResult.jsx'));

import { useTranslation } from './i18n/index.js';

// Failsafe lazy-import helper supporting default exports, named exports, and mixed bundlers
const lazyImport = (importFn, name) =>
  lazy(() =>
    importFn().then((m) => {
      let comp = (name && m[name]) || m.default || m;
      if (comp && comp.default && typeof comp !== 'function') {
        comp = comp.default;
      }
      return { default: comp };
    })
  );

// Shared role pages (same screen for Dealer / Depot / OEM / URC, only the copy differs - see variant prop)
const RoleNotifications = lazy(() => import('./components/common/RoleNotifications.jsx'));
const RoleSupport = lazy(() => import('./components/common/RoleSupport.jsx'));

// Auth Security Pages
const PasswordReset = lazyImport(() => import('./features/auth/PasswordReset.jsx'), 'PasswordReset');
const ForgotUsername = lazyImport(() => import('./features/auth/ForgotUsername.jsx'), 'ForgotUsername');
const Unauthorized = lazyImport(() => import('./features/auth/Unauthorized.jsx'), 'Unauthorized');
const SessionExpired = lazyImport(() => import('./features/auth/SessionExpired.jsx'), 'SessionExpired');

// 1. Beneficiary Pages
const BeneficiaryDashboard = lazyImport(() => import('./features/beneficiary/BeneficiaryDashboard.jsx'), 'BeneficiaryDashboard');
const BeneficiaryProfile = lazyImport(() => import('./features/beneficiary/BeneficiaryProfile.jsx'), 'BeneficiaryProfile');
const BeneficiaryEligibility = lazyImport(() => import('./features/beneficiary/BeneficiaryEligibility.jsx'), 'BeneficiaryEligibility');
const BeneficiaryProducts = lazyImport(() => import('./features/beneficiary/BeneficiaryProducts.jsx'), 'BeneficiaryProducts');
const BeneficiaryDemands = lazyImport(() => import('./features/beneficiary/BeneficiaryDemands.jsx'), 'BeneficiaryDemands');
const BeneficiaryDemandDetail = lazyImport(() => import('./features/beneficiary/BeneficiaryDemandDetail.jsx'), 'BeneficiaryDemandDetail');
const BeneficiaryCreateDemand = lazyImport(() => import('./features/beneficiary/BeneficiaryCreateDemand.jsx'), 'BeneficiaryCreateDemand');
const BeneficiaryOrders = lazyImport(() => import('./features/beneficiary/BeneficiaryOrders.jsx'), 'BeneficiaryOrders');
const BeneficiaryOrderDetail = lazyImport(() => import('./features/beneficiary/BeneficiaryOrderDetail.jsx'), 'BeneficiaryOrderDetail');
const BeneficiaryPayments = lazyImport(() => import('./features/beneficiary/BeneficiaryPayments.jsx'), 'BeneficiaryPayments');
const BeneficiaryNotifications = lazyImport(() => import('./features/beneficiary/BeneficiaryNotifications.jsx'), 'BeneficiaryNotifications');
const BeneficiaryDocuments = lazyImport(() => import('./features/beneficiary/BeneficiaryDocuments.jsx'), 'BeneficiaryDocuments');
const BeneficiaryTickets = lazyImport(() => import('./features/beneficiary/BeneficiaryTickets.jsx'), 'BeneficiaryTickets');
const BeneficiarySettings = lazyImport(() => import('./features/beneficiary/BeneficiarySettings.jsx'), 'BeneficiarySettings');

// CS Director Portal (Registration Approvals & Record Management)
const DirectorApprovals = lazyImport(() => import('./features/director/DirectorApprovals.jsx'), 'DirectorApprovals');

// 2. CSD-HO Official Pages (HQ Directorate)
const CsdDashboard = lazyImport(() => import('./features/csd/CsdDashboard.jsx'), 'CsdDashboard');
const CsdUsers = lazyImport(() => import('./features/csd/CsdUsers.jsx'), 'CsdUsers');
const CsdBeneficiaries = lazyImport(() => import('./features/csd/CsdBeneficiaries.jsx'), 'CsdBeneficiaries');
const CsdProducts = lazyImport(() => import('./features/csd/CsdProducts.jsx'), 'CsdProducts');
const CsdProductApprovals = lazyImport(() => import('./features/csd/CsdProductApprovals.jsx'), 'CsdProductApprovals');
const CsdCategories = lazyImport(() => import('./features/csd/CsdCategories.jsx'), 'CsdCategories');
const CsdOems = lazyImport(() => import('./features/csd/CsdOems.jsx'), 'CsdOems');
const CsdDealers = lazyImport(() => import('./features/csd/CsdDealers.jsx'), 'CsdDealers');
const CsdDepots = lazyImport(() => import('./features/csd/CsdDepots.jsx'), 'CsdDepots');
const CsdUrcs = lazyImport(() => import('./features/csd/CsdUrcs.jsx'), 'default');
const CsdDemands = lazyImport(() => import('./features/csd/CsdDemands.jsx'), 'CsdDemands');
const CsdOrders = lazyImport(() => import('./features/csd/CsdOrders.jsx'), 'CsdOrders');
const CsdPayments = lazyImport(() => import('./features/csd/CsdPayments.jsx'), 'CsdPayments');
const CsdReports = lazyImport(() => import('./features/csd/CsdReports.jsx'), 'CsdReports');
const CsdAuditLogs = lazyImport(() => import('./features/csd/CsdAuditLogs.jsx'), 'CsdAuditLogs');
const CsdLoginHistory = lazyImport(() => import('./features/csd/CsdLoginHistory.jsx'), 'CsdLoginHistory');
const CsdNotifications = lazyImport(() => import('./features/csd/CsdNotifications.jsx'), 'CsdNotifications');
const CsdContent = lazyImport(() => import('./features/csd/CsdContent.jsx'), 'CsdContent');
const CsdSupport = lazyImport(() => import('./features/csd/CsdSupport.jsx'), 'CsdSupport');
const CsdSettings = lazyImport(() => import('./features/csd/CsdSettings.jsx'), 'CsdSettings');
// Full-page "View details" screens (replace the old inline boxes under each table)
const CsdDemandDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdDemandDetail');
const CsdBeneficiaryDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdBeneficiaryDetail');
const CsdPaymentDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdPaymentDetail');
const CsdOrderDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdOrderDetail');
const CsdTicketDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdTicketDetail');
const CsdUserDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdUserDetail');
const CsdOemDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdOemDetail');
const CsdDealerDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdDealerDetail');
const CsdDepotDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdDepotDetail');
const CsdUrcDetail = lazyImport(() => import('./features/csd/CsdDetailPages.jsx'), 'CsdUrcDetail');

// 3. Depot Pages
const DepotDashboard = lazyImport(() => import('./features/depot/DepotDashboard.jsx'), 'DepotDashboard');
const DepotDemands = lazyImport(() => import('./features/depot/DepotDemands.jsx'), 'DepotDemands');
const DepotOrderImport = lazyImport(() => import('./features/depot/DepotOrderImport.jsx'), 'default');
const DepotOrderExport = lazyImport(() => import('./features/depot/DepotOrderExport.jsx'), 'default');
const DepotOrders = lazyImport(() => import('./features/depot/DepotOrders.jsx'), 'DepotOrders');
const DepotProducts = lazyImport(() => import('./features/depot/DepotProducts.jsx'), 'DepotProducts');
const DepotTransactions = lazyImport(() => import('./features/depot/DepotTransactions.jsx'), 'DepotTransactions');
const DepotReports = lazyImport(() => import('./features/depot/DepotReports.jsx'), 'DepotReports');
const DepotProfile = lazyImport(() => import('./features/depot/DepotProfile.jsx'), 'DepotProfile');


// 4. URC Pages
const UrcDashboard = lazyImport(() => import('./features/urc/UrcDashboard.jsx'), 'UrcDashboard');
const UrcProducts = lazyImport(() => import('./features/urc/UrcProducts.jsx'), 'UrcProducts');
const UrcDemands = lazyImport(() => import('./features/urc/UrcDemands.jsx'), 'UrcDemands');
const UrcOrders = lazyImport(() => import('./features/urc/UrcOrders.jsx'), 'UrcOrders');
const UrcReports = lazyImport(() => import('./features/urc/UrcReports.jsx'), 'UrcReports');
const UrcProfile = lazyImport(() => import('./features/urc/UrcProfile.jsx'), 'UrcProfile');

// 5. OEM Pages
const OemDashboard = lazyImport(() => import('./features/oem/OemDashboard.jsx'), 'OemDashboard');
const OemProducts = lazyImport(() => import('./features/oem/OemProducts.jsx'), 'OemProducts');
const OemDealers = lazyImport(() => import('./features/oem/OemDealers.jsx'), 'OemDealers');
const OemDealerProducts = lazyImport(() => import('./features/oem/OemDealerProducts.jsx'), 'OemDealerProducts');
const OemPricing = lazyImport(() => import('./features/oem/OemPricing.jsx'), 'OemPricing');
const OemOrders = lazyImport(() => import('./features/oem/OemOrders.jsx'), 'OemOrders');
const OemDemands = lazyImport(() => import('./features/oem/OemDemands.jsx'), 'OemDemands');
const OemDemandDetail = lazyImport(() => import('./features/oem/OemDemandDetail.jsx'), 'OemDemandDetail');
const OemDocuments = lazyImport(() => import('./features/oem/OemDocuments.jsx'), 'OemDocuments');
const OemReports = lazyImport(() => import('./features/oem/OemReports.jsx'), 'OemReports');
const OemDealerRequests = lazyImport(() => import('./features/oem/OemDealerRequests.jsx'), 'default');
const CsdDealerRequests = lazyImport(() => import('./features/csd/CsdDealerRequests.jsx'), 'default');
const NewDealerRequestPage = lazyImport(() => import('./features/dealerRequest/NewDealerRequestPage.jsx'), 'default');
const DealerRequestDetailPage = lazyImport(() => import('./features/dealerRequest/DealerRequestDetailPage.jsx'), 'default');
const DepotDealerRequests = lazyImport(() => import('./features/depot/DepotDealerRequests.jsx'), 'default');
const OemDealerDetail = lazyImport(() => import('./features/oem/OemDetailPages.jsx'), 'OemDealerDetail');
const OemOrderDetail = lazyImport(() => import('./features/oem/OemDetailPages.jsx'), 'OemOrderDetail');
const OemProfile = lazyImport(() => import('./features/oem/OemProfile.jsx'), 'OemProfile');

// 6. Dealer Pages
const DealerDashboard = lazyImport(() => import('./features/dealer/DealerDashboard.jsx'), 'DealerDashboard');
const DealerProducts = lazyImport(() => import('./features/dealer/DealerProducts.jsx'), 'DealerProducts');
const DealerOrders = lazyImport(() => import('./features/dealer/DealerOrders.jsx'), 'DealerOrders');
const DealerCustomers = lazyImport(() => import('./features/dealer/DealerCustomers.jsx'), 'DealerCustomers');
const DealerDocuments = lazyImport(() => import('./features/dealer/DealerDocuments.jsx'), 'DealerDocuments');
const DealerReports = lazyImport(() => import('./features/dealer/DealerReports.jsx'), 'DealerReports');
const DealerProfile = lazyImport(() => import('./features/dealer/DealerProfile.jsx'), 'DealerProfile');

// 7. Helpdesk Pages
const HelpdeskDashboard = lazyImport(() => import('./features/helpdesk/HelpdeskDashboard.jsx'), 'HelpdeskDashboard');
const HelpdeskTickets = lazyImport(() => import('./features/helpdesk/HelpdeskTickets.jsx'), 'HelpdeskTickets');
const HelpdeskTicketDetail = lazyImport(() => import('./features/helpdesk/HelpdeskTicketDetail.jsx'), 'HelpdeskTicketDetail');
const HelpdeskMyTickets = lazyImport(() => import('./features/helpdesk/HelpdeskQueues.jsx'), 'HelpdeskMyTickets');
const HelpdeskUnassigned = lazyImport(() => import('./features/helpdesk/HelpdeskQueues.jsx'), 'HelpdeskUnassigned');
const HelpdeskEscalated = lazyImport(() => import('./features/helpdesk/HelpdeskQueues.jsx'), 'HelpdeskEscalated');
const HelpdeskKnowledgeBase = lazyImport(() => import('./features/helpdesk/HelpdeskKnowledgeBase.jsx'), 'HelpdeskKnowledgeBase');
const HelpdeskArticleDetail = lazyImport(() => import('./features/helpdesk/HelpdeskArticleDetail.jsx'), 'HelpdeskArticleDetail');
const HelpdeskFaqs = lazyImport(() => import('./features/helpdesk/HelpdeskFaqs.jsx'), 'HelpdeskFaqs');
const HelpdeskReports = lazyImport(() => import('./features/helpdesk/HelpdeskReports.jsx'), 'HelpdeskReports');
const HelpdeskCallRecords = lazyImport(() => import('./features/helpdesk/HelpdeskCallRecords.jsx'), 'HelpdeskCallRecords');
const HelpdeskFeedback = lazyImport(() => import('./features/helpdesk/HelpdeskFeedback.jsx'), 'HelpdeskFeedback');
const HelpdeskProfile = lazyImport(() => import('./features/helpdesk/HelpdeskProfile.jsx'), 'HelpdeskProfile');

// 8. Admin Pages
const AdminDashboard = lazyImport(() => import('./features/admin/AdminDashboard.jsx'), 'AdminDashboard');
const AdminUsers = lazyImport(() => import('./features/admin/AdminUsers.jsx'), 'AdminUsers');
const AdminAddUser = lazyImport(() => import('./features/admin/AdminAddUser.jsx'), 'AdminAddUser');
const AdminRoles = lazyImport(() => import('./features/admin/AdminRoles.jsx'), 'AdminRoles');
const AdminPermissions = lazyImport(() => import('./features/admin/AdminPermissions.jsx'), 'AdminPermissions');
const AdminSystemSettings = lazyImport(() => import('./features/admin/AdminSystemSettings.jsx'), 'AdminSystemSettings');
const AdminAuditLogs = lazyImport(() => import('./features/admin/AdminAuditLogs.jsx'), 'AdminAuditLogs');
const AdminAuthenticationLogs = lazyImport(() => import('./features/admin/AdminAuthenticationLogs.jsx'), 'AdminAuthenticationLogs');
const AdminNotifications = lazyImport(() => import('./features/admin/AdminNotifications.jsx'), 'AdminNotifications');
const AdminReports = lazyImport(() => import('./features/admin/AdminReports.jsx'), 'AdminReports');
const AdminSecurity = lazyImport(() => import('./features/admin/AdminSecurity.jsx'), 'AdminSecurity');
const AdminProfile = lazyImport(() => import('./features/admin/AdminProfile.jsx'), 'AdminProfile');
const AdminBanners = lazyImport(() => import('./features/admin/AdminBanners.jsx'), 'default');
const AdminUserDetail = lazyImport(() => import('./features/admin/AdminUserDetail.jsx'), 'AdminUserDetail');
const AdminUserEdit = lazyImport(() => import('./features/admin/AdminUserEdit.jsx'), 'AdminUserEdit');
const DepotDemandDetail = lazyImport(() => import('./features/depot/DepotDemandDetail.jsx'), 'DepotDemandDetail');
const ProductFormPage = lazyImport(() => import('./features/catalog/ProductFormPage.jsx'), 'ProductFormPage');
const OemFormPage = lazyImport(() => import('./features/csd/OemFormPage.jsx'), 'default');
const DealerFormPage = lazyImport(() => import('./features/csd/DealerFormPage.jsx'), 'default');
const DepotFormPage = lazyImport(() => import('./features/csd/DepotFormPage.jsx'), 'default');
const UrcFormPage = lazyImport(() => import('./features/csd/UrcFormPage.jsx'), 'default');
const OemPricingFormPage = lazyImport(() => import('./features/oem/OemPricingFormPage.jsx'), 'default');
const OemDealerProductFormPage = lazyImport(() => import('./features/oem/OemDealerProductFormPage.jsx'), 'default');
const OemExcelImportPage = lazyImport(() => import('./features/oem/OemExcelImportPage.jsx'), 'default');

export default function App() {
  const { isHindi } = useTranslation();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Suspense fallback={<Loader label={isHindi ? 'प्रमाणित पोर्टल मॉड्यूल लोड हो रहा है...' : 'Loading certified portal module...'} />}>
      <Routes>
        {/* PUBLIC STOREFRONT LAYER */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/search" element={<Search />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/categories" element={<Products />} />
          <Route path="/register" element={<Register />} />
          <Route path="/info/:topic" element={<Info />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/success" element={<CheckoutSuccess />} />
          <Route path="/demands" element={<Demands />} />
          <Route path="/demands/:id" element={<DemandDetail />} />
          <Route path="/demands/:id/resubmit" element={<ResubmitDemand />} />
          <Route path="/payment/:demandId" element={<DemandDetail />} />


          {/* AUTH SECURITY LAYER */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<PasswordReset />} />
          <Route path="/forgot-username" element={<ForgotUsername />} />
          <Route path="/reset-password" element={<PasswordReset />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/session-expired" element={<SessionExpired />} />
          <Route path="/auth/digilocker/callback" element={<DigiLockerCallback />} />
          <Route path="/auth/entitylocker/callback" element={<EntityLockerCallback />} />

        </Route>

        {/* =========================================================
            AUTHENTICATED ENTERPRISE PORTAL (Wrapped in AppShell)
            ========================================================= */}
        <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>

          {/* 1. BENEFICIARY PORTAL */}
          <Route path="/beneficiary/dashboard" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryDashboard /></RoleRoute>} />
          <Route path="/beneficiary/profile" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryProfile /></RoleRoute>} />
          <Route path="/beneficiary/eligibility" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryEligibility /></RoleRoute>} />
          <Route path="/beneficiary/products" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryProducts /></RoleRoute>} />
          <Route path="/beneficiary/demands" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryDemands /></RoleRoute>} />
          <Route path="/beneficiary/demands/new" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryCreateDemand /></RoleRoute>} />
          <Route path="/beneficiary/demands/:id" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryDemandDetail /></RoleRoute>} />
          <Route path="/beneficiary/orders" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryOrders /></RoleRoute>} />
          <Route path="/beneficiary/orders/:id" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryOrderDetail /></RoleRoute>} />
          <Route path="/beneficiary/payments" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryPayments /></RoleRoute>} />
          {/* SBIePay / NDML return here (backend PAYMENT_RESULT_URL = <frontend>/payments/result) */}
          <Route path="/payments/result" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><PaymentResult /></RoleRoute>} />
          <Route path="/payment/result" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><PaymentResult /></RoleRoute>} />
          <Route path="/beneficiary/notifications" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryNotifications /></RoleRoute>} />
          <Route path="/beneficiary/documents" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryDocuments /></RoleRoute>} />
          <Route path="/beneficiary/support" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryTickets /></RoleRoute>} />
          <Route path="/beneficiary/tickets" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiaryTickets /></RoleRoute>} />
          <Route path="/beneficiary/settings" element={<RoleRoute allowedRoles={[ROLES.BENEFICIARY]}><BeneficiarySettings /></RoleRoute>} />

          {/* 2. CSD-HO OFFICIAL & SYSTEM ADMIN MONITORING PORTAL */}
          <Route path="/csd/dashboard" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDashboard /></RoleRoute>} />
          <Route path="/csd/users" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdUsers /></RoleRoute>} />
          <Route path="/csd/users/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdUserDetail /></RoleRoute>} />
          <Route path="/csd/beneficiaries" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdBeneficiaries /></RoleRoute>} />
          <Route path="/csd/beneficiaries/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdBeneficiaryDetail /></RoleRoute>} />
          <Route path="/csd/products" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdProducts /></RoleRoute>} />
          <Route path="/csd/product-approvals" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdProductApprovals /></RoleRoute>} />
          <Route path="/csd/excel-import" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><OemExcelImportPage /></RoleRoute>} />
          <Route path="/csd/products/new" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><ProductFormPage /></RoleRoute>} />
          <Route path="/csd/products/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><ProductFormPage /></RoleRoute>} />
          <Route path="/csd/categories" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdCategories /></RoleRoute>} />
          <Route path="/csd/oems" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdOems /></RoleRoute>} />
          <Route path="/csd/oems/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdOemDetail /></RoleRoute>} />
          <Route path="/csd/oems/new" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><OemFormPage /></RoleRoute>} />
          <Route path="/csd/oems/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><OemFormPage /></RoleRoute>} />
          <Route path="/csd/dealers" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDealers /></RoleRoute>} />
          <Route path="/csd/dealers/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDealerDetail /></RoleRoute>} />
          <Route path="/csd/dealer-requests" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDealerRequests /></RoleRoute>} />
          <Route path="/csd/dealer-requests/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DealerRequestDetailPage mode="csd" /></RoleRoute>} />
          <Route path="/csd/dealers/new" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DealerFormPage /></RoleRoute>} />
          <Route path="/csd/dealers/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DealerFormPage /></RoleRoute>} />
          <Route path="/csd/dealer-products" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DealerProducts /></RoleRoute>} />
          <Route path="/csd/depots" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDepots /></RoleRoute>} />
          <Route path="/csd/depots/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDepotDetail /></RoleRoute>} />
          <Route path="/csd/depots/new" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DepotFormPage /></RoleRoute>} />
          <Route path="/csd/depots/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DepotFormPage /></RoleRoute>} />
          <Route path="/csd/urcs" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdUrcs /></RoleRoute>} />
          <Route path="/csd/urcs/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdUrcDetail /></RoleRoute>} />
          <Route path="/csd/urcs/new" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><UrcFormPage /></RoleRoute>} />
          <Route path="/csd/urcs/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><UrcFormPage /></RoleRoute>} />
          <Route path="/csd/demands" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDemands /></RoleRoute>} />
          <Route path="/csd/demands/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdDemandDetail /></RoleRoute>} />
          <Route path="/csd/orders" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdOrders /></RoleRoute>} />
          <Route path="/csd/orders/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdOrderDetail /></RoleRoute>} />
          <Route path="/csd/payments" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdPayments /></RoleRoute>} />
          <Route path="/csd/payments/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdPaymentDetail /></RoleRoute>} />
          <Route path="/csd/reports" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdReports /></RoleRoute>} />
          <Route path="/csd/audit-logs" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdAuditLogs /></RoleRoute>} />
          <Route path="/csd/login-history" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdLoginHistory /></RoleRoute>} />
          <Route path="/csd/notifications" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdNotifications /></RoleRoute>} />
          <Route path="/csd/content" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdContent /></RoleRoute>} />
          <Route path="/csd/support" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdSupport /></RoleRoute>} />
          <Route path="/csd/support/:id" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdTicketDetail /></RoleRoute>} />
          <Route path="/csd/settings" element={<RoleRoute allowedRoles={[ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><CsdSettings /></RoleRoute>} />
          <Route path="/admin/demands" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><CsdDemands /></RoleRoute>} />
          <Route path="/admin/demands/:id" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><CsdDemandDetail /></RoleRoute>} />

          {/* 3. DEPOT OFFICIAL PORTAL */}
          <Route path="/depot/dashboard" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotDashboard /></RoleRoute>} />
          <Route path="/depot/demands" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotDemands /></RoleRoute>} />
          <Route path="/depot/demands/:id" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotDemandDetail /></RoleRoute>} />
          <Route path="/depot/order-import" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotOrderImport /></RoleRoute>} />
          <Route path="/depot/order-export" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotOrderExport /></RoleRoute>} />
          <Route path="/depot/orders" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotOrders /></RoleRoute>} />
          <Route path="/depot/products" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotProducts /></RoleRoute>} />
          <Route path="/depot/transactions" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotTransactions /></RoleRoute>} />
          <Route path="/depot/reports" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotReports /></RoleRoute>} />
          <Route path="/depot/notifications" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><RoleNotifications variant="depot" /></RoleRoute>} />
          <Route path="/depot/support" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><RoleSupport variant="depot" /></RoleRoute>} />
          <Route path="/depot/profile" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotProfile /></RoleRoute>} />
          <Route path="/depot/dealer-requests" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DepotDealerRequests /></RoleRoute>} />
          <Route path="/depot/dealer-requests/:id" element={<RoleRoute allowedRoles={[ROLES.DEPOT_OFFICIAL]}><DealerRequestDetailPage mode="depot" /></RoleRoute>} />

          {/* 4. URC PORTAL */}
          <Route path="/urc/dashboard" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcDashboard /></RoleRoute>} />
          <Route path="/urc/products" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcProducts /></RoleRoute>} />
          <Route path="/urc/demands" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcDemands /></RoleRoute>} />
          <Route path="/urc/orders" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcOrders /></RoleRoute>} />
          <Route path="/urc/reports" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcReports /></RoleRoute>} />
          <Route path="/urc/notifications" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><RoleNotifications variant="urc" /></RoleRoute>} />
          <Route path="/urc/support" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><RoleSupport variant="urc" /></RoleRoute>} />
          <Route path="/urc/profile" element={<RoleRoute allowedRoles={[ROLES.URC_USER]}><UrcProfile /></RoleRoute>} />

          {/* 5. OEM PORTAL */}
          <Route path="/oem/dashboard" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDashboard /></RoleRoute>} />
          <Route path="/oem/products" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemProducts /></RoleRoute>} />
          <Route path="/oem/excel-import" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemExcelImportPage /></RoleRoute>} />
          <Route path="/oem/products/new" element={<RoleRoute allowedRoles={[ROLES.OEM]}><ProductFormPage /></RoleRoute>} />
          <Route path="/oem/products/:id/edit" element={<RoleRoute allowedRoles={[ROLES.OEM]}><ProductFormPage /></RoleRoute>} />
          <Route path="/oem/dealers" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDealers /></RoleRoute>} />
          <Route path="/oem/dealers/:id" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDealerDetail /></RoleRoute>} />
          <Route path="/oem/dealer-products" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDealerProducts /></RoleRoute>} />
          <Route path="/oem/dealer-products/new" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDealerProductFormPage /></RoleRoute>} />
          <Route path="/oem/pricing" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemPricing /></RoleRoute>} />
          <Route path="/oem/pricing/new" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemPricingFormPage /></RoleRoute>} />
          <Route path="/oem/pricing/:id/edit" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemPricingFormPage /></RoleRoute>} />
          <Route path="/oem/orders" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemOrders /></RoleRoute>} />
          <Route path="/oem/orders/:id" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemOrderDetail /></RoleRoute>} />
          <Route path="/oem/demands" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDemands /></RoleRoute>} />
          <Route path="/oem/demands/:id" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDemandDetail /></RoleRoute>} />
          <Route path="/oem/documents" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDocuments /></RoleRoute>} />
          <Route path="/oem/reports" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemReports /></RoleRoute>} />
          <Route path="/oem/notifications" element={<RoleRoute allowedRoles={[ROLES.OEM]}><RoleNotifications variant="oem" /></RoleRoute>} />
          <Route path="/oem/support" element={<RoleRoute allowedRoles={[ROLES.OEM]}><RoleSupport variant="oem" /></RoleRoute>} />
          <Route path="/oem/profile" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemProfile /></RoleRoute>} />
          <Route path="/oem/dealer-requests" element={<RoleRoute allowedRoles={[ROLES.OEM]}><OemDealerRequests /></RoleRoute>} />
          <Route path="/oem/dealer-requests/new" element={<RoleRoute allowedRoles={[ROLES.OEM]}><NewDealerRequestPage /></RoleRoute>} />
          <Route path="/oem/dealer-requests/:id" element={<RoleRoute allowedRoles={[ROLES.OEM]}><DealerRequestDetailPage mode="oem" /></RoleRoute>} />

          {/* 6. DEALER PORTAL */}
          <Route path="/dealer/dashboard" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}>
            <DealerDashboard />
            </RoleRoute>} />
          <Route path="/dealer/demands" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerDashboard /></RoleRoute>} />
          <Route path="/dealer/products" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER, ROLES.CSD_OFFICIAL, ROLES.ADMIN]}><DealerProducts /></RoleRoute>} />
          <Route path="/dealer/orders" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerOrders /></RoleRoute>} />
          <Route path="/dealer/customers" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerCustomers /></RoleRoute>} />
          <Route path="/dealer/documents" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerDocuments /></RoleRoute>} />
          <Route path="/dealer/reports" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerReports /></RoleRoute>} />
          <Route path="/dealer/notifications" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><RoleNotifications variant="dealer" /></RoleRoute>} />
          <Route path="/dealer/support" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><RoleSupport variant="dealer" /></RoleRoute>} />
          <Route path="/dealer/profile" element={<RoleRoute allowedRoles={[ROLES.DEALER_USER]}><DealerProfile /></RoleRoute>} />

          {/* 7. HELPDESK PORTAL */}
          <Route path="/helpdesk/dashboard" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskDashboard /></RoleRoute>} />
          <Route path="/helpdesk/tickets" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskTickets /></RoleRoute>} />
          <Route path="/helpdesk/tickets/:id" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskTicketDetail /></RoleRoute>} />
          <Route path="/helpdesk/my-tickets" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskMyTickets /></RoleRoute>} />
          <Route path="/helpdesk/unassigned" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskUnassigned /></RoleRoute>} />
          <Route path="/helpdesk/escalated" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskEscalated /></RoleRoute>} />
          <Route path="/helpdesk/knowledge-base" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskKnowledgeBase /></RoleRoute>} />
          <Route path="/helpdesk/knowledge-base/:id" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskArticleDetail /></RoleRoute>} />
          <Route path="/helpdesk/faqs" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskFaqs /></RoleRoute>} />
          <Route path="/helpdesk/reports" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskReports /></RoleRoute>} />
          <Route path="/helpdesk/call-records" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskCallRecords /></RoleRoute>} />
          <Route path="/helpdesk/feedback" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskFeedback /></RoleRoute>} />
          <Route path="/helpdesk/profile" element={<RoleRoute allowedRoles={[ROLES.HELPDESK_AGENT, ROLES.HELPDESK_SUPERVISOR]}><HelpdeskProfile /></RoleRoute>} />

          {/* 8. SYSTEM ADMINISTRATOR PORTAL */}
          <Route path="/admin/dashboard" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminDashboard /></RoleRoute>} />
          <Route path="/admin/users" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminUsers /></RoleRoute>} />
          <Route path="/admin/users/new" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminAddUser /></RoleRoute>} />
          <Route path="/admin/users/:id" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminUserDetail /></RoleRoute>} />
          <Route path="/admin/users/:id/edit" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminUserEdit /></RoleRoute>} />
          <Route path="/admin/roles" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminRoles /></RoleRoute>} />
          <Route path="/admin/permissions" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminPermissions /></RoleRoute>} />
          <Route path="/admin/system-settings" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminSystemSettings /></RoleRoute>} />
          <Route path="/admin/audit-logs" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminAuditLogs /></RoleRoute>} />
          <Route path="/admin/authentication-logs" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminAuthenticationLogs /></RoleRoute>} />
          <Route path="/admin/notifications" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminNotifications /></RoleRoute>} />
          <Route path="/admin/reports" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminReports /></RoleRoute>} />
          <Route path="/admin/security" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminSecurity /></RoleRoute>} />
          <Route path="/admin/profile" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminProfile /></RoleRoute>} />
          <Route path="/admin/banners" element={<RoleRoute allowedRoles={[ROLES.ADMIN]}><AdminBanners /></RoleRoute>} />

          {/* 9. CS DIRECTOR PORTAL (Sole Authority for Registration Approvals & User Edits) */}
          <Route path="/director/approvals" element={<RoleRoute allowedRoles={[ROLES.CS_DIRECTOR]}><DirectorApprovals defaultTab="PENDING" /></RoleRoute>} />
          <Route path="/director/beneficiaries" element={<RoleRoute allowedRoles={[ROLES.CS_DIRECTOR]}><DirectorApprovals defaultTab="ALL" /></RoleRoute>} />
          <Route path="/director/users" element={<RoleRoute allowedRoles={[ROLES.CS_DIRECTOR]}><DirectorApprovals defaultTab="ALL" /></RoleRoute>} />
          <Route path="/director/users/:id" element={<RoleRoute allowedRoles={[ROLES.CS_DIRECTOR]}><AdminUserDetail /></RoleRoute>} />
          <Route path="/director/users/:id/edit" element={<RoleRoute allowedRoles={[ROLES.CS_DIRECTOR]}><AdminUserEdit /></RoleRoute>} />

        </Route>

        {/* 404 NOT FOUND */}
        <Route path="*" element={<PublicLayout><NotFound /></PublicLayout>} />
      </Routes>
    </Suspense>
  );
}
