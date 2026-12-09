import { LayoutDashboard, User, Package, FileText, Truck, CreditCard, Users, Store, Layers, Building2, Warehouse, History, FileCheck, ShieldAlert, PhoneCall, MessageSquare, BookOpen, Image, UserCheck, Upload, Download, UserPlus, Settings, HelpCircle, FileSpreadsheet, Bell } from 'lucide-react';
import { ROLES } from '../permissions/roles.js';

export const ROLE_SIDEBAR_NAV = {
  [ROLES.CS_DIRECTOR]: [
    { title: 'Registration Approvals', titleKey: 'common.sidebar.registrationApprovals', to: '/director/approvals', icon: UserCheck },
    { title: 'User Directory & Edits', titleKey: 'common.sidebar.userDirectoryEdits', to: '/director/beneficiaries', icon: Users },
  ],

  [ROLES.BENEFICIARY]: [
    { title: 'My Demands', titleKey: 'common.sidebar.myDemands', to: '/beneficiary/demands', icon: FileText },
    { title: 'Supply Orders', titleKey: 'common.sidebar.supplyOrders', to: '/beneficiary/orders', icon: Truck },
    { title: 'Payments', titleKey: 'common.sidebar.payments', to: '/beneficiary/payments', icon: CreditCard },
    { title: 'Profile & Records', titleKey: 'common.sidebar.profileRecords', to: '/beneficiary/profile', icon: User },
    { title: 'Documents', titleKey: 'common.sidebar.documents', to: '/beneficiary/documents', icon: FileCheck },
    { title: 'Settings', titleKey: 'common.sidebar.settings', to: '/beneficiary/settings', icon: Settings },
  ],

  [ROLES.CSD]: [
    { title: 'HO Dashboard', titleKey: 'common.sidebar.hoDashboard', to: '/csd/dashboard', icon: LayoutDashboard },
    { title: 'AFD Demands', titleKey: 'common.sidebar.afdDemands', to: '/csd/demands', icon: FileText },
    { title: 'Supply Orders', titleKey: 'common.sidebar.supplyOrders', to: '/csd/orders', icon: Truck },
    { title: 'Treasury Payments', titleKey: 'common.sidebar.treasuryPayments', to: '/csd/payments', icon: CreditCard },
    { title: 'Beneficiary Registry', titleKey: 'common.sidebar.beneficiaryRegistry', to: '/csd/beneficiaries', icon: Users },
    { title: 'Product Catalogue', titleKey: 'common.sidebar.productCatalogue', to: '/csd/products', icon: Package },
    { title: 'Product Approvals', titleKey: 'common.sidebar.productApprovals', to: '/csd/product-approvals', icon: FileCheck },
    { title: 'Bulk Excel Import', titleKey: 'common.sidebar.bulkExcelImport', to: '/csd/excel-import', icon: Upload },
    { title: 'Categories & Quotas', titleKey: 'common.sidebar.categoriesQuotas', to: '/csd/categories', icon: Layers },
    { title: 'OEM Partners', titleKey: 'common.sidebar.oemPartners', to: '/csd/oems', icon: Building2 },
    { title: 'Dealer Network', titleKey: 'common.sidebar.dealerNetwork', to: '/csd/dealers', icon: Store },
    { title: 'Dealer Requests', titleKey: 'common.sidebar.dealerRequests', to: '/csd/dealer-requests', icon: UserPlus },
    { title: 'Regional Depots', titleKey: 'common.sidebar.regionalDepots', to: '/csd/depots', icon: Warehouse },
    { title: 'URC Canteens', titleKey: 'common.sidebar.urcCanteens', to: '/csd/urcs', icon: Store },
    { title: 'Reports & MIS', titleKey: 'common.sidebar.reportsMis', to: '/csd/reports', icon: FileSpreadsheet },
    { title: 'Audit Logs', titleKey: 'common.sidebar.auditLogs', to: '/csd/audit-logs', icon: ShieldAlert },
    { title: 'Login History', titleKey: 'common.sidebar.loginHistory', to: '/csd/login-history', icon: History },
  ],

  [ROLES.DEPOT]: [
    { title: 'Depot Dashboard', titleKey: 'common.sidebar.depotDashboard', to: '/depot/dashboard', icon: LayoutDashboard },
    { title: 'Received Demands', titleKey: 'common.sidebar.receivedDemands', to: '/depot/demands', icon: FileText },
    { title: 'Order Import', titleKey: 'common.sidebar.orderImport', to: '/depot/order-import', icon: Upload },
    { title: 'Order Export', titleKey: 'common.sidebar.orderExport', to: '/depot/order-export', icon: Download },
    { title: 'Dealer Requests', titleKey: 'common.sidebar.dealerRequests', to: '/depot/dealer-requests', icon: UserPlus },
    { title: 'Depot Profile', titleKey: 'common.sidebar.depotProfile', to: '/depot/profile', icon: Warehouse },
  ],

  [ROLES.URC]: [
    { title: 'URC Dashboard', titleKey: 'common.sidebar.urcDashboard', to: '/urc/dashboard', icon: LayoutDashboard },
    { title: 'Local Demands', titleKey: 'common.sidebar.localDemands', to: '/urc/demands', icon: FileText },
    { title: 'URC Profile', titleKey: 'common.sidebar.urcProfile', to: '/urc/profile', icon: Store },
  ],

  [ROLES.OEM]: [
    { title: 'OEM Dashboard', titleKey: 'common.sidebar.oemDashboard', to: '/oem/dashboard', icon: LayoutDashboard },
    { title: 'Product Catalog', titleKey: 'common.sidebar.productCatalog', to: '/oem/products', icon: Package },
    { title: 'Excel Import', titleKey: 'common.sidebar.excelImport', to: '/oem/excel-import', icon: Upload },
    { title: 'Authorized Dealers', titleKey: 'common.sidebar.authorizedDealers', to: '/oem/dealers', icon: Store },
    { title: 'New Dealer Requests', titleKey: 'common.sidebar.newDealerRequests', to: '/oem/dealer-requests', icon: UserPlus },
    { title: 'Dealer Products', titleKey: 'common.sidebar.dealerProducts', to: '/oem/dealer-products', icon: Layers },
    { title: 'State Pricing', titleKey: 'common.sidebar.statePricing', to: '/oem/pricing', icon: CreditCard },
    { title: 'AFD Demands', titleKey: 'common.sidebar.afdDemands', to: '/oem/demands', icon: FileText },
    { title: 'Supply Orders', titleKey: 'common.sidebar.supplyOrders', to: '/oem/orders', icon: Truck },
    { title: 'OEM Profile', titleKey: 'common.sidebar.oemProfile', to: '/oem/profile', icon: Building2 },
  ],

  [ROLES.DEALER]: [
    { title: 'Verification Desk', titleKey: 'common.sidebar.verificationDesk', to: '/dealer/dashboard', icon: FileCheck },
    { title: 'Vehicle Handover', titleKey: 'common.sidebar.vehicleHandover', to: '/dealer/orders', icon: Truck },
    { title: 'Allotted Inventory', titleKey: 'common.sidebar.allottedInventory', to: '/dealer/products', icon: Package },
    { title: 'Customer Deliveries', titleKey: 'common.sidebar.customerDeliveries', to: '/dealer/customers', icon: Users },
    { title: 'Delivery Proofs', titleKey: 'common.sidebar.deliveryProofs', to: '/dealer/documents', icon: FileCheck },
    { title: 'Dealer Reports', titleKey: 'common.sidebar.dealerReports', to: '/dealer/reports', icon: FileSpreadsheet },
    { title: 'Notifications', titleKey: 'common.sidebar.notifications', to: '/dealer/notifications', icon: Bell },
    { title: 'Support', titleKey: 'common.sidebar.support', to: '/dealer/support', icon: HelpCircle },
    { title: 'Showroom Profile', titleKey: 'common.sidebar.showroomProfile', to: '/dealer/profile', icon: Store },
  ],

  [ROLES.HELPDESK_AGENT]: [
    { title: 'Agent Dashboard', titleKey: 'common.sidebar.agentDashboard', to: '/helpdesk/dashboard', icon: LayoutDashboard },
    { title: 'All Tickets', titleKey: 'common.sidebar.allTickets', to: '/helpdesk/tickets', icon: MessageSquare },
    { title: 'My Tickets', titleKey: 'common.sidebar.myTickets', to: '/helpdesk/my-tickets', icon: FileText },
    { title: 'Unassigned Queue', titleKey: 'common.sidebar.unassignedQueue', to: '/helpdesk/unassigned', icon: HelpCircle },
    { title: 'Escalated Queue', titleKey: 'common.sidebar.escalatedQueue', to: '/helpdesk/escalated', icon: ShieldAlert },
    { title: 'Knowledge Base', titleKey: 'common.sidebar.knowledgeBase', to: '/helpdesk/knowledge-base', icon: BookOpen },
    { title: 'Portal FAQs', titleKey: 'common.sidebar.portalFaqs', to: '/helpdesk/faqs', icon: FileCheck },
    { title: 'Call Records', titleKey: 'common.sidebar.callRecords', to: '/helpdesk/call-records', icon: PhoneCall },
    { title: 'User Feedback', titleKey: 'common.sidebar.userFeedback', to: '/helpdesk/feedback', icon: MessageSquare },
    { title: 'SLA Reports', titleKey: 'common.sidebar.slaReports', to: '/helpdesk/reports', icon: FileSpreadsheet },
    { title: 'Agent Profile', titleKey: 'common.sidebar.agentProfile', to: '/helpdesk/profile', icon: User },
  ],

  [ROLES.HELPDESK_SUPERVISOR]: [
    { title: 'Supervisor Dashboard', titleKey: 'common.sidebar.supervisorDashboard', to: '/helpdesk/dashboard', icon: LayoutDashboard },
    { title: 'All Tickets Queue', titleKey: 'common.sidebar.allTicketsQueue', to: '/helpdesk/tickets', icon: MessageSquare },
    { title: 'Unassigned Queue', titleKey: 'common.sidebar.unassignedQueue', to: '/helpdesk/unassigned', icon: HelpCircle },
    { title: 'Escalated (L2-L4)', titleKey: 'common.sidebar.escalatedL2L4', to: '/helpdesk/escalated', icon: ShieldAlert },
    { title: 'Knowledge Base', titleKey: 'common.sidebar.knowledgeBase', to: '/helpdesk/knowledge-base', icon: BookOpen },
    { title: 'Portal FAQs', titleKey: 'common.sidebar.portalFaqs', to: '/helpdesk/faqs', icon: FileCheck },
    { title: 'Call Records', titleKey: 'common.sidebar.callRecords', to: '/helpdesk/call-records', icon: PhoneCall },
    { title: 'User Feedback', titleKey: 'common.sidebar.userFeedback', to: '/helpdesk/feedback', icon: MessageSquare },
    { title: 'SLA & Agent Reports', titleKey: 'common.sidebar.slaAgentReports', to: '/helpdesk/reports', icon: FileSpreadsheet },
    { title: 'Supervisor Profile', titleKey: 'common.sidebar.supervisorProfile', to: '/helpdesk/profile', icon: User },
  ],

  [ROLES.ADMIN]: [
    { title: 'HO Dashboard', titleKey: 'common.sidebar.hoDashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { title: 'User Management', titleKey: 'common.sidebar.userManagement', to: '/admin/users', icon: Users },
    { title: 'Product Catalog', titleKey: 'common.sidebar.productCatalog', to: '/csd/products', icon: Package },
    { title: 'Product Approvals', titleKey: 'common.sidebar.productApprovals', to: '/csd/product-approvals', icon: FileCheck },
    { title: 'Categories', titleKey: 'common.sidebar.categories', to: '/csd/categories', icon: Layers },
    { title: 'OEMs / Manufacturers', titleKey: 'common.sidebar.oemsManufacturers', to: '/csd/oems', icon: Building2 },
    { title: 'Dealer Network', titleKey: 'common.sidebar.dealerNetwork', to: '/csd/dealers', icon: Store },
    { title: 'Dealer Requests', titleKey: 'common.sidebar.dealerRequests', to: '/csd/dealer-requests', icon: UserPlus },
    { title: 'Depot Management', titleKey: 'common.sidebar.depotManagement', to: '/csd/depots', icon: Warehouse },
    { title: 'URC Management', titleKey: 'common.sidebar.urcManagement', to: '/csd/urcs', icon: Store },
    { title: 'Demand Monitoring', titleKey: 'common.sidebar.demandMonitoring', to: '/csd/demands', icon: FileText },
    { title: 'Supply Orders', titleKey: 'common.sidebar.supplyOrders', to: '/csd/orders', icon: Truck },
    { title: 'Payment Registry', titleKey: 'common.sidebar.paymentRegistry', to: '/csd/payments', icon: CreditCard },
    { title: 'Content & Banners', titleKey: 'common.sidebar.contentBanners', to: '/admin/banners', icon: Image },
    { title: 'Audit Logs', titleKey: 'common.sidebar.auditLogs', to: '/admin/audit-logs', icon: ShieldAlert },
    { title: 'System Reports', titleKey: 'common.sidebar.systemReports', to: '/admin/reports', icon: FileSpreadsheet },
  ],
};
