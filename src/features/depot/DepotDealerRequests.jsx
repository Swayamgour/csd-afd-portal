import React from 'react';
import DealerRequestsBoard from '../dealerRequest/DealerRequestsBoard.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DepotDealerRequests() {
  const { isHindi } = useTranslation();
  const TABS = [
    { id: 'all', label: isHindi ? 'सभी' : 'All', statuses: '' },
    { id: 'todo', label: isHindi ? 'सत्यापन हेतु' : 'To verify', statuses: 'WITH_DEPOT' },
    { id: 'submitted', label: isHindi ? 'व्यवस्थापक को भेजे गए' : 'Submitted to Admin', statuses: 'DEPOT_VERIFIED' },
    { id: 'done', label: isHindi ? 'पूर्ण' : 'Completed', statuses: 'DEALER_CREATED,REJECTED,CANCELLED' },
  ];

  return (
    <DealerRequestsBoard
      title={isHindi ? 'डीलर सत्यापन अनुरोध' : 'Dealer Verification Requests'}
      subtitle={isHindi ? 'व्यवस्थापक द्वारा अग्रेषित नए डीलर अनुरोध। डीलर का सत्यापन करें, रिपोर्ट और फ़ोटो अपलोड करें, फिर व्यवस्थापक को सबमिट करें।' : 'New dealer requests forwarded by Admin. Verify the dealer, upload the report and photos, then submit to Admin.'}
      breadcrumbs={[{ label: isHindi ? 'डिपो पोर्टल' : 'Depot Portal', href: '/depot/dashboard' }, { label: isHindi ? 'डीलर अनुरोध' : 'Dealer Requests' }]}
      tabs={TABS}
      detailBasePath="/depot/dealer-requests"
      showOem
    />
  );
}
