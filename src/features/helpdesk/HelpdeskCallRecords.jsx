import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { DataTable } from '../../components/common/DataTable';

import { FilterBar } from '../../components/common/FilterBar';
import { ExportButton } from '../../components/common/ExportButton';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskCallRecords = () => {
  const { isHindi } = useTranslation();
  const [search, setSearch] = useState('');

  const callData = [
    { id: 'CALL-9041', citizen: 'Subedar R. S. Pathania', mobile: '+91 98765 11092', category: isHindi ? 'भुगतान गेटवे' : 'Payment Gateway', duration: '4m 12s', disposition: isHindi ? 'टिकट बनाया गया' : 'Ticket Created', agent: 'Agent Vikram Singh', time: '14 Oct 2024, 11:42 AM' },
    { id: 'CALL-9040', citizen: 'Havildar Anuj Verma', mobile: '+91 98110 33412', category: isHindi ? 'पात्रता पूछताछ' : 'Eligibility Inquiry', duration: '2m 45s', disposition: isHindi ? 'कॉल पर हल' : 'Resolved on Call', agent: 'Agent Meena Roy', time: '14 Oct 2024, 11:15 AM' },
    { id: 'CALL-9039', citizen: 'Capt (Retd) S. K. Nair', mobile: '+91 97654 22198', category: isHindi ? 'चेसिस VIN ट्रैकिंग' : 'Chassis VIN Tracking', duration: '6m 10s', disposition: isHindi ? 'डिपो को एस्केलेटेड' : 'Escalated to Depot', agent: 'Agent Vikram Singh', time: '14 Oct 2024, 10:50 AM' },
    { id: 'CALL-9038', citizen: 'Smt. Gayatri Devi (Family)', mobile: '+91 94220 88910', category: isHindi ? 'दस्तावेज़ पुनः अपलोड' : 'Document Re-upload', duration: '5m 30s', disposition: isHindi ? 'मार्गदर्शन दिया गया' : 'Guidance Given', agent: 'Agent Rajesh Jha', time: '14 Oct 2024, 10:12 AM' }
  ];

  const columns = [
    { header: isHindi ? 'कॉल संदर्भ' : 'Call Ref', accessor: 'id', render: (c) => <strong>{c.id}</strong> },
    { header: isHindi ? 'कॉलर / नागरिक' : 'Caller / Citizen', accessor: 'citizen' },
    { header: isHindi ? 'मोबाइल संख्या' : 'Mobile Number', accessor: 'mobile' },
    { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category' },
    { header: isHindi ? 'अवधि' : 'Duration', accessor: 'duration' },
    {
      header: isHindi ? 'निष्पादन' : 'Disposition',
      accessor: 'disposition',
      render: (c) => <span className="badge badge-subtle-slate">{c.disposition}</span>
    },
    { header: isHindi ? 'संबंधित एजेंट' : 'Attending Agent', accessor: 'agent' },
    { header: isHindi ? 'कॉल समय-मुहर' : 'Call Timestamp', accessor: 'time' }
  ];

  const filtered = callData.filter(c =>
    !search || c.citizen.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="helpdesk-call-records-page">
      <PageHeader
        title={isHindi ? 'टेलीफ़ोनी एवं IVR कॉल रिकॉर्ड्स' : 'Telephony & IVR Call Records'}
        subtitle={isHindi ? 'इनबाउंड टोल-फ़्री नागरिक कॉल लॉग और टेलीफ़ोनी निष्पादन ट्रैकिंग' : 'Inbound toll-free citizen call logs and telephony disposition tracking'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'कॉल रिकॉर्ड्स' : 'Call Records' }
        ]}
        actions={<ExportButton data={filtered} filename="Telephony_Call_Logs" />}
      />

      <Card>
        <FilterBar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder={isHindi ? 'कॉल संदर्भ, नागरिक नाम, फ़ोन से खोजें...' : 'Search by Call Ref, Citizen name, phone...'}
        />
        <DataTable columns={columns} data={filtered} />
      </Card>
    </div>
  );
};
