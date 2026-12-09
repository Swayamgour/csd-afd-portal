import React, { useMemo } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import { useGetDemandsQuery } from '../../redux/api/demandApi.js';
import { Users } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export default function DealerCustomers() {
  const { isHindi } = useTranslation();
  const { data: demandsData, isLoading } = useGetDemandsQuery();
  const demands = demandsData?.items || [];

  // Deduplicate customers across demands
  const customers = useMemo(() => {
    const map = new Map();
    for (const d of demands) {
      const b = d.beneficiaryId || {};
      const u = d.userId || {};
      const id = b._id || u._id || d.demandNo;
      if (!map.has(id)) {
        map.set(id, {
          id,
          serviceNumber: b.serviceNumber || (isHindi ? 'रक्षा कार्मिक' : 'Defence Staff'),
          name: b.fullName || u.name || (isHindi ? 'लाभार्थी' : 'Beneficiary'),
          rank: b.rank || (isHindi ? 'सशस्त्र बल' : 'Armed Forces'),
          category: b.category || 'DEFENCE',
          phone: b.mobile || u.mobile || '—',
          email: u.email || '—',
          latestDemand: d.demandNo,
          productName: d.productSnapshot?.name || (isHindi ? 'आवंटित वस्तु' : 'Allotted Item'),
        });
      }
    }
    return Array.from(map.values());
  }, [demands, isHindi]);

  const columns = [
    {
      header: isHindi ? 'सेवा संख्या' : 'Service No.',
      accessor: 'serviceNumber',
      render: (r) => <span className="font-mono font-semibold text-brand">{r.serviceNumber}</span>
    },
    {
      header: isHindi ? 'लाभार्थी का नाम' : 'Beneficiary Name',
      accessor: 'name',
      render: (r) => <span className="font-semibold text-navy">{r.name}</span>
    },
    {
      header: isHindi ? 'रैंक / कैडर' : 'Rank / Cadre',
      accessor: 'rank',
      render: (r) => <span>{r.rank}</span>
    },
    {
      header: isHindi ? 'संपर्क मोबाइल' : 'Contact Mobile',
      accessor: 'phone',
      render: (r) => <span className="font-mono">{r.phone}</span>
    },
    {
      header: isHindi ? 'आधिकारिक ईमेल' : 'Official Email',
      accessor: 'email',
      render: (r) => <span className="small muted">{r.email}</span>
    },
    {
      header: isHindi ? 'चयनित वाहन' : 'Selected Vehicle',
      accessor: 'productName',
      render: (r) => <span className="badge micro info">{r.productName}</span>
    }
  ];

  return (
    <div className="dealer-customers-page">
      <PageHeader
        title={isHindi ? 'आवंटित लाभार्थी ग्राहक' : 'Beneficiary Customers Assigned'}
        subtitle={isHindi ? 'रक्षा कार्मिक जिन्होंने वाहन डिलीवरी के लिए इस डीलरशिप का चयन किया है' : 'Defence personnel who have selected this dealership for vehicle delivery'}
      />
      <Card>
        <DataTable
          columns={columns}
          data={customers}
          loading={isLoading}
          emptyMessage={
            <div className="p-4 text-center">
              <Users size={36} className="text-muted mb-1 text-center-auto-m" />
              <h3 className="h4 font-bold">{isHindi ? 'अभी तक कोई ग्राहक आवंटित नहीं हुआ' : 'No Customers Assigned Yet'}</h3>
              <p className="text-muted small">
                {isHindi
                  ? 'चेकआउट के समय आपकी डीलरशिप चुनने वाले ग्राहक स्वतः इस सूची में दिखाई देंगे।'
                  : 'Customers who choose your dealership at checkout will automatically appear in this roster.'}
              </p>
            </div>
          }
        />
      </Card>
    </div>
  );
}
