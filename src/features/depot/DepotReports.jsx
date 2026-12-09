import React from 'react';
import { RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { useGetDemandsReportQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function DepotReports() {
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
      header: isHindi ? 'लाभार्थी' : 'Beneficiary',
      accessor: 'beneficiaryId',
      render: (r) => r.beneficiaryId?.fullName || r.beneficiaryId?.name || (isHindi ? 'आवेदक' : 'Applicant'),
    },
    {
      header: isHindi ? 'उत्पाद मॉडल' : 'Product Model',
      accessor: 'productSnapshot',
      render: (r) => r.productSnapshot?.name || 'AFD Product',
    },
    {
      header: isHindi ? 'आवंटित डीलर' : 'Assigned Dealer',
      accessor: 'dealerId',
      render: (r) => r.dealerId?.name || (isHindi ? 'डीलर' : 'Dealer'),
    },
    {
      header: isHindi ? 'स्वीकृत मूल्य' : 'Sanction Value',
      accessor: 'totalAmount',
      render: (r) => `₹ ${(r.totalAmount || 0).toLocaleString(locale)}`,
    },
    {
      header: t('common.status'),
      accessor: 'status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="depot-reports-page">
      <PageHeader
        title={isHindi ? 'क्षेत्रीय डिपो प्रदर्शन एवं स्वीकृति रिपोर्ट' : 'Regional Depot Performance & Sanction Reports'}
        subtitle={isHindi ? 'क्षेत्रीय खरीद प्रगति और डीलर प्रेषण आंकड़े' : 'Zonal procurement throughput and dealer dispatch metrics'}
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
