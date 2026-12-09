import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { StatCard } from '../../components/common/StatCard';
import { DataTable } from '../../components/common/DataTable';
import { ExportButton } from '../../components/common/ExportButton';
import { useTranslation } from '../../i18n/index.js';


export const HelpdeskReports = () => {
  const { isHindi } = useTranslation();
  const [tierFilter, setTierFilter] = useState('ALL');

  const reportData = [
    { tier: isHindi ? 'स्तर 1: हेल्पडेस्क फ्रंटलाइन' : 'Level 1: Helpdesk Frontline', received: 1420, resolved: 1190, escalated: 230, avgTime: isHindi ? '3.4 घंटे' : '3.4 Hours', slaCompliance: '96.2%' },
    { tier: isHindi ? 'स्तर 2: तकनीकी गेटवे' : 'Level 2: Technical Gateway', received: 340, resolved: 295, escalated: 45, avgTime: isHindi ? '11.8 घंटे' : '11.8 Hours', slaCompliance: '91.5%' },
    { tier: isHindi ? 'स्तर 3: कोर डेटाबेस एवं OEM' : 'Level 3: Core Database & OEM', received: 85, resolved: 72, escalated: 13, avgTime: isHindi ? '28.4 घंटे' : '28.4 Hours', slaCompliance: '88.0%' },
    { tier: isHindi ? 'स्तर 4: सीएसडी मुख्यालय कार्यकारी' : 'Level 4: CSD HQ Executive', received: 18, resolved: 17, escalated: 1, avgTime: isHindi ? '42.0 घंटे' : '42.0 Hours', slaCompliance: '94.4%' }
  ];

  const columns = [
    { header: isHindi ? 'एस्केलेशन स्तर' : 'Escalation Tier', accessor: 'tier', render: (r) => <strong>{r.tier}</strong> },
    { header: isHindi ? 'प्राप्त शिकायतें' : 'Incidents Received', accessor: 'received' },
    { header: isHindi ? 'आंतरिक रूप से हल' : 'Resolved Internally', accessor: 'resolved' },
    { header: isHindi ? 'आगे एस्केलेटेड' : 'Escalated Further', accessor: 'escalated' },
    { header: isHindi ? 'औसत समाधान समय' : 'Avg Resolution Time', accessor: 'avgTime' },
    {
      header: isHindi ? 'SLA अनुपालन दर' : 'SLA Compliance Rate',
      accessor: 'slaCompliance',
      render: (r) => <span className="sla-compliant-text">{r.slaCompliance}</span>
    }
  ];

  return (
    <div className="helpdesk-reports-page">
      <PageHeader
        title={isHindi ? 'हेल्पडेस्क SLA एवं शिकायत MIS विश्लेषण' : 'Helpdesk SLA & Grievance MIS Analytics'}
        subtitle={isHindi ? 'निस्तारण प्रदर्शन, स्तर समाधान मीट्रिक्स और नागरिक संतुष्टि संकेतक' : 'Turnaround performance, tier resolution metrics, and citizen satisfaction indicators'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'रिपोर्ट्स' : 'Reports' }
        ]}
        actions={<ExportButton data={reportData} filename="Helpdesk_SLA_Performance" />}
      />

      <div className="csd-kpi-grid mb-md">
        <StatCard title={isHindi ? 'समग्र SLA अनुपालन' : 'Overall SLA Compliance'} value="94.8%" change="+1.2%" isPositive={true} subtitle={isHindi ? 'लक्ष्य: >=92%' : 'Target: >=92%'} />
        <StatCard title={isHindi ? 'कुल निपटाए गए टिकट' : 'Total Tickets Handled'} value="1,863" subtitle={isHindi ? 'इस तिमाही' : 'This Quarter'} />
        <StatCard title={isHindi ? 'प्रथम संपर्क समाधान' : 'First Contact Resolution'} value="63.8%" subtitle={isHindi ? 'L1 फ्रंटलाइन समापन' : 'L1 Frontline Closure'} />
        <StatCard title={isHindi ? 'औसत समाधान समय' : 'Average Resolution'} value={isHindi ? '8.4 घंटे' : '8.4 hrs'} subtitle={isHindi ? 'सभी स्तर संयुक्त' : 'All Tiers Combined'} />
      </div>

      <Card title={isHindi ? 'शिकायत स्तर विवरण' : 'Grievance Tier Breakdown'}>
        <DataTable columns={columns} data={reportData} />
      </Card>
    </div>
  );
};
