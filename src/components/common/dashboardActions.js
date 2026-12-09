import { Users, FileText, Package, FileSpreadsheet, CreditCard, Truck, Store, Factory, MessageSquare, HelpCircle, ShieldAlert, BookOpen, FileCheck, Banknote, UserCheck } from 'lucide-react';

// Big, simple shortcuts shown at the top of every role dashboard.
// Routes match layouts/navConfig.js.
export const DASHBOARD_ACTIONS = {
  admin: [
    { label: 'Manage users', labelHi: 'उपयोगकर्ता प्रबंधन', hint: 'Add, edit or suspend accounts', hintHi: 'खाते जोड़ें, संपादित या निलंबित करें', to: '/admin/users', icon: Users },
    { label: 'Watch demands', labelHi: 'मांग निगरानी', hint: 'See every AFD demand', hintHi: 'सभी AFD मांगें देखें', to: '/csd/demands', icon: FileText, tone: 'info' },
    { label: 'Product catalogue', labelHi: 'उत्पाद कैटलॉग', hint: 'Add or update products', hintHi: 'उत्पाद जोड़ें या अपडेट करें', to: '/csd/products', icon: Package, tone: 'success' },
    { label: 'System reports', labelHi: 'सिस्टम रिपोर्ट', hint: 'View and download reports', hintHi: 'रिपोर्ट देखें और डाउनलोड करें', to: '/admin/reports', icon: FileSpreadsheet, tone: 'warning' },
  ],
  csd: [
    { label: 'Review demands', labelHi: 'मांग समीक्षा', hint: 'Check demands waiting for action', hintHi: 'कार्रवाई हेतु लंबित मांगें जांचें', to: '/csd/demands', icon: FileText },
    { label: 'Payments', labelHi: 'भुगतान', hint: 'Track money received', hintHi: 'प्राप्त भुगतान ट्रैक करें', to: '/csd/payments', icon: Banknote, tone: 'success' },
    { label: 'Beneficiaries', labelHi: 'लाभार्थी', hint: 'Check registrations', hintHi: 'पंजीकरण जांचें', to: '/csd/beneficiaries', icon: UserCheck, tone: 'info' },
    { label: 'MIS reports', labelHi: 'MIS रिपोर्ट', hint: 'Download national reports', hintHi: 'राष्ट्रीय रिपोर्ट डाउनलोड करें', to: '/csd/reports', icon: FileSpreadsheet, tone: 'warning' },
  ],
  depot: [
    { label: 'Received demands', labelHi: 'प्राप्त मांगें', hint: 'Approve or reject demands', hintHi: 'मांगें स्वीकृत या अस्वीकृत करें', to: '/depot/demands', icon: FileText, tone: 'warning' },
    { label: 'Supply orders', labelHi: 'सप्लाई ऑर्डर', hint: 'Track orders sent out', hintHi: 'भेजे गए ऑर्डर ट्रैक करें', to: '/depot/orders', icon: Truck },
    { label: 'Depot reports', labelHi: 'डिपो रिपोर्ट', hint: 'View and download reports', hintHi: 'रिपोर्ट देखें और डाउनलोड करें', to: '/depot/reports', icon: FileSpreadsheet, tone: 'info' },
  ],
  urc: [
    { label: 'Local demands', labelHi: 'स्थानीय मांगें', hint: 'Demands from your station', hintHi: 'आपके स्टेशन की मांगें', to: '/urc/demands', icon: FileText, tone: 'warning' },
    { label: 'Supply orders', labelHi: 'सप्लाई ऑर्डर', hint: 'Hand over and track orders', hintHi: 'ऑर्डर सौंपें और ट्रैक करें', to: '/urc/orders', icon: Truck },
    { label: 'Entitled products', labelHi: 'पात्र उत्पाद', hint: 'See what can be ordered', hintHi: 'ऑर्डर करने योग्य उत्पाद देखें', to: '/urc/products', icon: Package, tone: 'success' },
    { label: 'URC reports', labelHi: 'URC रिपोर्ट', hint: 'View and download reports', hintHi: 'रिपोर्ट देखें और डाउनलोड करें', to: '/urc/reports', icon: FileSpreadsheet, tone: 'info' },
  ],
  oem: [
    { label: 'My products', labelHi: 'मेरे उत्पाद', hint: 'Add or edit your catalogue', hintHi: 'अपना कैटलॉग जोड़ें या संपादित करें', to: '/oem/products', icon: Factory },
    { label: 'Dealers', labelHi: 'डीलर नेटवर्क', hint: 'See authorised dealers', hintHi: 'अधिकृत डीलर देखें', to: '/oem/dealers', icon: Store, tone: 'info' },
    { label: 'State pricing', labelHi: 'राज्यवार मूल्य', hint: 'Set prices by state', hintHi: 'राज्य के अनुसार मूल्य तय करें', to: '/oem/pricing', icon: CreditCard, tone: 'success' },
    { label: 'Supply orders', labelHi: 'सप्लाई ऑर्डर', hint: 'Track orders to deliver', hintHi: 'डिलीवरी हेतु ऑर्डर ट्रैक करें', to: '/oem/orders', icon: Truck, tone: 'warning' },
  ],
  helpdesk: [
    { label: 'All tickets', labelHi: 'सभी टिकट', hint: 'Open the full queue', hintHi: 'संपूर्ण कतार खोलें', to: '/helpdesk/tickets', icon: MessageSquare },
    { label: 'Unassigned', labelHi: 'अनावंटित', hint: 'Pick up a new ticket', hintHi: 'नया टिकट चुनें', to: '/helpdesk/unassigned', icon: HelpCircle, tone: 'warning' },
    { label: 'Escalated', labelHi: 'उच्चस्तरीय (Escalated)', hint: 'Cases needing attention', hintHi: 'ध्यान देने योग्य मामले', to: '/helpdesk/escalated', icon: ShieldAlert, tone: 'danger' },
    { label: 'Knowledge base', labelHi: 'ज्ञानकोश', hint: 'Find answers fast', hintHi: 'त्वरित उत्तर खोजें', to: '/helpdesk/knowledge-base', icon: BookOpen, tone: 'info' },
  ],
  beneficiary: [
    { label: 'Browse catalogue', labelHi: 'कैटलॉग देखें', hint: 'Choose a vehicle or item', hintHi: 'वाहन या उत्पाद चुनें', to: '/beneficiary/products', icon: Package },
    { label: 'My demands', labelHi: 'मेरी मांगें', hint: 'Track your requests', hintHi: 'अपने अनुरोध ट्रैक करें', to: '/beneficiary/demands', icon: FileText, tone: 'warning' },
    { label: 'Payments', labelHi: 'भुगतान', hint: 'Pay or view receipts', hintHi: 'भुगतान करें या रसीद देखें', to: '/beneficiary/payments', icon: CreditCard, tone: 'success' },
    { label: 'My documents', labelHi: 'मेरे दस्तावेज़', hint: 'Upload and check papers', hintHi: 'दस्तावेज़ अपलोड एवं जांचें', to: '/beneficiary/documents', icon: FileCheck, tone: 'info' },
  ],
  dealer: [
    { label: 'Vehicle handover', labelHi: 'वाहन हैंडओवर', hint: 'Deliver to beneficiaries', hintHi: 'लाभार्थियों को डिलीवरी करें', to: '/dealer/orders', icon: Truck },
    { label: 'Allotted inventory', labelHi: 'आवंटित इन्वेंटरी', hint: 'See your stock', hintHi: 'अपना स्टॉक देखें', to: '/dealer/products', icon: Package, tone: 'success' },
    { label: 'Delivery proofs', labelHi: 'डिलीवरी प्रमाण', hint: 'Upload signed documents', hintHi: 'हस्ताक्षरित दस्तावेज़ अपलोड करें', to: '/dealer/documents', icon: FileCheck, tone: 'warning' },
    { label: 'Reports', labelHi: 'रिपोर्ट', hint: 'View and download reports', hintHi: 'रिपोर्ट देखें और डाउनलोड करें', to: '/dealer/reports', icon: FileSpreadsheet, tone: 'info' },
  ],
};

export default DASHBOARD_ACTIONS;
