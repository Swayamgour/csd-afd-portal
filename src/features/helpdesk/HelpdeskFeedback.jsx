import React from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { StatCard } from '../../components/common/StatCard';
import { DataTable } from '../../components/common/DataTable';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskFeedback = () => {
  const { isHindi } = useTranslation();
  const feedbacks = [
    { id: 'FB-881', citizen: 'Col (Retd) D. S. Brar', ticketId: 'HD-2024-8801', rating: '⭐⭐⭐⭐⭐ (5/5)', comment: isHindi ? 'मेरे भुगतान चालान समस्या को 2 घंटे में हल कर दिया। अत्यंत त्वरित सेवा।' : 'Resolved my payment challan issue within 2 hours. Extremely prompt service.', date: '14 Oct 2024' },
    { id: 'FB-880', citizen: 'Subedar Major K. Raman', ticketId: 'HD-2024-8802', rating: '⭐⭐⭐⭐ (4/5)', comment: isHindi ? 'Hyundai Creta के लिए डीलर आवंटन के संबंध में अच्छा मार्गदर्शन।' : 'Good guidance regarding dealer allocation for Hyundai Creta.', date: '13 Oct 2024' },
    { id: 'FB-879', citizen: 'Smt. Kamla Bai (Spouse)', ticketId: 'HD-2024-8799', rating: '⭐⭐⭐⭐⭐ (5/5)', comment: isHindi ? 'एजेंट बहुत विनम्र थे और उन्होंने डिजिटल पीपीओ अपलोड में मदद की।' : 'The agent was very polite and helped with digital PPO upload.', date: '12 Oct 2024' },
    { id: 'FB-878', citizen: 'Havildar P. C. Joshi', ticketId: 'HD-2024-8780', rating: '⭐⭐⭐ (3/5)', comment: isHindi ? 'भुगतान स्थिति साफ होने में 24 घंटे लगे, लेकिन समस्या हल हो गई।' : 'Took 24 hours to clear the payment status, but issue got resolved.', date: '11 Oct 2024' }
  ];

  const columns = [
    { header: isHindi ? 'प्रतिक्रिया आईडी' : 'Feedback ID', accessor: 'id', render: (f) => <strong>{f.id}</strong> },
    { header: isHindi ? 'लाभार्थी' : 'Beneficiary', accessor: 'citizen' },
    { header: isHindi ? 'संबंधित टिकट' : 'Linked Ticket', accessor: 'ticketId' },
    { header: isHindi ? 'नागरिक रेटिंग' : 'Citizen Rating', accessor: 'rating', render: (f) => <span className="font-semibold">{f.rating}</span> },
    { header: isHindi ? 'लाभार्थी टिप्पणी' : 'Beneficiary Remarks', accessor: 'comment', render: (f) => <span className="portal-italic-comment">"{f.comment}"</span> },
    { header: isHindi ? 'प्राप्त दिनांक' : 'Received On', accessor: 'date' }
  ];

  return (
    <div className="helpdesk-feedback-page">
      <PageHeader
        title={isHindi ? 'नागरिक प्रतिक्रिया एवं CSAT सर्वेक्षण स्कोर' : 'Citizen Feedback & CSAT Survey Scores'}
        subtitle={isHindi ? 'समाधान उपरांत संतुष्टि सर्वेक्षण प्रतिक्रियाएं और नागरिक फ़ीडबैक ऑडिट' : 'Post-resolution satisfaction survey responses and citizen feedback audits'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'प्रतिक्रिया' : 'Feedback' }
        ]}
      />

      <div className="csd-kpi-grid mb-md">
        <StatCard title={isHindi ? 'समग्र CSAT स्कोर' : 'Overall CSAT Score'} value="4.7 / 5.0" change="+0.2" isPositive={true} subtitle={isHindi ? '94% संतुष्ट' : '94% Satisfied'} />
        <StatCard title={isHindi ? 'कुल पूर्ण सर्वेक्षण' : 'Total Surveys Completed'} value="842" subtitle={isHindi ? 'इस माह' : 'This Month'} />
        <StatCard title={isHindi ? '5-स्टार रेटिंग' : '5-Star Ratings'} value="712" subtitle={isHindi ? 'कुल का 84.5%' : '84.5% of total'} />
        <StatCard title={isHindi ? 'नेट प्रमोटर स्कोर (NPS)' : 'Net Promoter Score (NPS)'} value="+68" isPositive={true} subtitle={isHindi ? 'बेंचमार्क >= 50' : 'Benchmark >= 50'} />
      </div>

      <Card title={isHindi ? 'हालिया लाभार्थी सर्वेक्षण प्रतिक्रियाएं' : 'Recent Beneficiary Survey Responses'}>
        <DataTable columns={columns} data={feedbacks} />
      </Card>
    </div>
  );
};
