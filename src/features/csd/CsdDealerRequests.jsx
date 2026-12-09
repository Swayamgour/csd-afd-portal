import React from 'react';
import DealerRequestsBoard from '../dealerRequest/DealerRequestsBoard.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function CsdDealerRequests() {
  const { isHindi } = useTranslation();
  const tabs = [
    { id: 'all', label: isHindi ? 'सभी' : 'All', statuses: '' },
    { id: 'action', label: isHindi ? 'मेरी कार्रवाई आवश्यक' : 'Needs my action', statuses: 'PENDING_ADMIN,DEPOT_VERIFIED' },
    { id: 'field', label: isHindi ? 'डिपो के पास' : 'With Depot', statuses: 'WITH_DEPOT' },
    { id: 'created', label: isHindi ? 'डीलर निर्मित' : 'Dealer created', statuses: 'DEALER_CREATED' },
    { id: 'closed', label: isHindi ? 'अस्वीकृत / निरस्त' : 'Rejected / Cancelled', statuses: 'REJECTED,CANCELLED' },
  ];

  return (
    <DealerRequestsBoard
      title={isHindi ? 'डीलर अनुरोध' : 'Dealer Requests'}
      subtitle={
        isHindi
          ? 'नए डीलरों के लिए OEM अनुरोध। डिपो को अग्रेषित करें (राज्य के अनुसार स्वतः चयनित), डिपो के सत्यापन की समीक्षा करें, फिर डीलर को स्वचालित रूप से बनाने के लिए स्वीकृत करें।'
          : "OEM requests for new dealers. Forward to the depot (auto-selected by state), review the depot's verification, then approve to create the dealer automatically."
      }
      breadcrumbs={[{ label: isHindi ? 'प्रशासन' : 'Admin', href: '/csd/dashboard' }, { label: isHindi ? 'डीलर अनुरोध' : 'Dealer Requests' }]}
      tabs={tabs}
      detailBasePath="/csd/dealer-requests"
      showOem
      showDepot
    />
  );
}
