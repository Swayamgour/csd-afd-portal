import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PlusCircle, RefreshCw, CheckCircle2, AlertCircle, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { formatCurrency } from '../../utils/formatters.js';
import { useGetOemDealerProductsListQuery, useUpdateOemDealerProductMutation, useDeleteOemDealerProductMutation, useGetOemDealersQuery, useGetOemProductsQuery } from '../../redux/api/oemApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function OemDealerProducts() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedDealerFilter, setSelectedDealerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formError, setFormError] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (location.state?.toast) {
      setToastMessage(location.state.toast);
      window.history.replaceState({}, document.title);
      const timer = setTimeout(() => setToastMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [location]);

  const queryParams = useMemo(() => {
    const p = { page, limit: pageSize };
    if (selectedDealerFilter) p.dealerId = selectedDealerFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [selectedDealerFilter, statusFilter, page, pageSize]);

  const {
    data: mappingsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetOemDealerProductsListQuery(queryParams);

  const { data: dealersData } = useGetOemDealersQuery({ limit: 50, active: true });
  const { data: productsData } = useGetOemProductsQuery({ limit: 50, status: 'ACTIVE' });

  const [updateMapping, { isLoading: isUpdating }] = useUpdateOemDealerProductMutation();
  const [deleteMapping, { isLoading: isDeleting }] = useDeleteOemDealerProductMutation();

  const mappings = mappingsData?.items || [];
  const meta = mappingsData?.meta || {};
  const dealers = dealersData?.items || [];
  const products = productsData?.items || [];

  const handleOpenCreate = () => {
    navigate('/oem/dealer-products/new');
  };

  const handleToggleActive = async (mapping) => {
    try {
      if (mapping.active) {
        await deleteMapping(mapping._id).unwrap();
        setToastMessage(
          isHindi
            ? `${mapping.dealerId?.name || 'डीलर'} के लिए आवंटन निष्क्रिय किया गया।`
            : `Deactivated allotment for ${mapping.dealerId?.name || 'dealer'}.`
        );
      } else {
        await updateMapping({
          id: mapping._id,
          active: true,
          status: 'ACTIVE',
        }).unwrap();
        setToastMessage(
          isHindi
            ? `${mapping.dealerId?.name || 'डीलर'} के लिए आवंटन सक्रिय किया गया।`
            : `Activated allotment for ${mapping.dealerId?.name || 'dealer'}.`
        );
      }
      setTimeout(() => setToastMessage(null), 5000);
    } catch (err) {
      setFormError(err?.data?.message || err?.message || (isHindi ? 'मैपिंग स्थिति अपडेट करने में विफल।' : 'Failed to update mapping status.'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'डीलरशिप शोरूम' : 'Dealership Showroom',
      accessor: 'dealerId',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-800">{r.dealerId?.name || '—'}</div>
          <div className="muted small font-mono">
            {r.dealerId?.code} {r.dealerId?.city ? `· ${r.dealerId.city}, ${r.dealerId.state || ''}` : ''}
          </div>
        </div>
      ),
    },
    {
      header: isHindi ? 'आवंटित वाहन मॉडल' : 'Allotted Vehicle Model',
      accessor: 'productId',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-800">{r.productId?.name || '—'}</div>
          <div className="muted small font-mono">SKU: {r.productId?.sku || '—'}</div>
        </div>
      ),
    },
    {
      header: isHindi ? 'सीएसडी दर' : 'CSD Rate',
      accessor: 'price',
      render: (r) => (
        <span className="font-mono font-medium text-brand">
          {r.productId?.price ? formatCurrency(r.productId.price) : '—'}
        </span>
      ),
    },
    {
      header: isHindi ? 'उपलब्धता / डिलीवरी' : 'Availability / Delivery',
      accessor: 'availabilityStatus',
      render: (r) => (
        <div>
          {r.availabilityStatus ? (
            <Badge variant={r.availabilityStatus === 'AVAILABLE' ? 'success' : 'warning'}>
              {r.availabilityStatus}
            </Badge>
          ) : (
            <span className="muted small">—</span>
          )}
          {r.estimatedDeliveryDays ? (
            <div className="muted small mt-hair">{isHindi ? `अनुमानित ${r.estimatedDeliveryDays} दिन` : `Est. ${r.estimatedDeliveryDays} days`}</div>
          ) : null}
        </div>
      ),
    },
    {
      header: isHindi ? 'आवंटन स्थिति' : 'Allotment Status',
      accessor: 'active',
      render: (r) => (
        <Badge variant={r.active ? 'success' : 'neutral'}>
          {r.active ? (isHindi ? 'अधिकृत' : 'Authorized') : (isHindi ? 'निष्क्रिय' : 'Deactivated')}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: '_id',
      render: (r) => (
        <Button
          size="sm"
          variant={r.active ? 'outline' : 'primary'}
          loading={isUpdating || isDeleting}
          onClick={() => handleToggleActive(r)}
        >
          {r.active ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
        </Button>
      ),
    },
  ];

  return (
    <div className="oem-dealer-products-page space-y-6">
      <PageHeader
        title={isHindi ? 'डीलरशिप उत्पाद आवंटन' : 'Dealership Product Allotments'}
        subtitle={isHindi ? 'OEM रक्षा दर अनुबंध मॉडलों के स्टॉक और हैंडओवर के लिए विशिष्ट शोरूम अधिकृत करें' : 'Authorize specific showrooms to inventory and handover OEM defense rate contract models'}
        breadcrumbs={[
          { label: isHindi ? 'OEM पोर्टल' : 'OEM Portal', href: '/oem/dashboard' },
          { label: isHindi ? 'डीलर उत्पाद' : 'Dealer Products' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {isHindi ? 'सिंक करें' : 'Sync'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={PlusCircle}
              onClick={handleOpenCreate}
            >
              {isHindi ? 'डीलरशिप अधिकृत करें' : 'Authorize Dealership'}
            </Button>
          </div>
        }
      />

      {toastMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover-text-ok cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {formError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            <span className="font-medium">{formError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormError('')}
            className="text-red-600 hover-text-bad cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap gap-2 justify-between items-center mb-3">
          <div className="flex gap-2 items-center flex-1 max-w-md">
            <select
              className="form-control w-64"
              value={selectedDealerFilter}
              onChange={(e) => {
                setSelectedDealerFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी डीलरशिप' : 'All Dealerships'}</option>
              {dealers.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.city})
                </option>
              ))}
            </select>

            <select
              className="form-control w-44"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{isHindi ? 'सभी स्थितियां' : 'All Statuses'}</option>
              <option value="ACTIVE">{isHindi ? 'केवल सक्रिय' : 'Active Only'}</option>
              <option value="INACTIVE">{isHindi ? 'केवल निष्क्रिय' : 'Inactive Only'}</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={mappings}
          loading={isLoading}
          pagination={{
            page: meta.page || page,
            totalPages: meta.totalPages || meta.pages || Math.ceil((meta.total || 0) / pageSize) || 1,
            totalItems: meta.total ?? mappings.length,
            pageSize,
            onPageChange: (newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            onPageSizeChange: (newLimit) => {
              setPageSize(newLimit);
              setPage(1);
            },
          }}
          emptyTitle={isHindi ? 'कोई डीलरशिप मैपिंग नहीं मिली' : 'No dealership mappings found'}
          emptyText={isHindi ? 'आपके फ़िल्टर से मेल खाने वाला कोई डीलरशिप उत्पाद आवंटन नहीं मिला।' : 'No dealership product allotments found matching your filter.'}
        />
      </Card>
    </div>
  );
}
