import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useGetDemandsReportQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function UrcReports() {
  const { t, locale, isHindi } = useTranslation();
  const { data: demandsData, isLoading: loading, isFetching, refetch } = useGetDemandsReportQuery();

  const demands = Array.isArray(demandsData)
    ? demandsData
    : Array.isArray(demandsData?.items)
    ? demandsData.items
    : [];

  const columns = [
    {
      header: t('beneficiary.demands.demandNo'),
      accessor: 'demandNo',
      render: (r) => <span className="font-semibold text-brand">{r.demandNo || r._id}</span>,
    },
    {
      header: t('checkout.beneficiaryCard.beneficiaryName'),
      accessor: 'beneficiaryId',
      render: (r) => r.beneficiaryId?.fullName || r.beneficiaryId?.name || (isHindi ? 'आवेदक' : 'Applicant'),
    },
    {
      header: isHindi ? 'वाहन / आइटम मॉडल' : 'Vehicle / Item Model',
      accessor: 'productSnapshot',
      render: (r) => r.productSnapshot?.name || 'AFD Product',
    },
    {
      header: isHindi ? 'आवंटित डिपो' : 'Assigned Depot',
      accessor: 'depotId',
      render: (r) => r.depotId?.name || (isHindi ? 'डिपो' : 'Depot'),
    },
    {
      header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Value',
      accessor: 'totalAmount',
      render: (r) => `₹ ${(r.totalAmount || 0).toLocaleString(locale)}`,
    },
    { header: t('common.status'), accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="urc-reports-page">
      <PageHeader
        title={isHindi ? 'यूआरसी मांग एवं सत्यापन रिपोर्ट' : 'URC Demands & Verification Reports'}
        subtitle={isHindi ? 'इस कैंटीन द्वारा समर्थित कार्मिक आवेदनों का सारांश' : 'Summary of personnel applications endorsed by this canteen'}
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            loading={isFetching}
            onClick={() => refetch()}
          >
            {t('common.refresh')}
          </Button>
        }
      />
      <Card>
        <DataTable columns={columns} data={demands} loading={loading} />
      </Card>
    </div>
  );
}
