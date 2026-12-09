import React from 'react';
import { useNavigate } from 'react-router-dom';
import DealerRequestsBoard from '../dealerRequest/DealerRequestsBoard.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function OemDealerRequests() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const tabs = [
    { id: 'all', label: isHindi ? 'सभी' : 'All', statuses: '' },
    { id: 'progress', label: isHindi ? 'प्रगति पर' : 'In progress', statuses: 'PENDING_ADMIN,WITH_DEPOT,DEPOT_VERIFIED' },
    { id: 'created', label: isHindi ? 'डीलर निर्मित' : 'Dealer created', statuses: 'DEALER_CREATED' },
    { id: 'closed', label: isHindi ? 'अस्वीकृत / निरस्त' : 'Rejected / Cancelled', statuses: 'REJECTED,CANCELLED' },
  ];
  return (
    <DealerRequestsBoard
      title={isHindi ? 'नए डीलर अनुरोध' : 'New Dealer Requests'}
      subtitle={
        isHindi
          ? 'नए अधिकृत डीलर का अनुरोध करें। प्रशासन इसे सत्यापन के लिए डीलर के राज्य के डिपो को अग्रेषित करता है; स्वीकृत होने पर डीलर स्वतः बन जाता है और उसे लॉगिन ईमेल प्राप्त होता है।'
          : "Request a new authorized dealer. Admin forwards it to the depot of the dealer's state for verification; once approved, the dealer is created automatically and gets a login email."
      }
      breadcrumbs={[{ label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' }, { label: isHindi ? 'डीलर अनुरोध' : 'Dealer Requests' }]}
      tabs={tabs}
      newLabel={isHindi ? 'नया डीलर अनुरोध' : 'New dealer request'}
      onNew={() => navigate('/oem/dealer-requests/new')}
      detailBasePath="/oem/dealer-requests"
      showDepot
    />
  );
}
