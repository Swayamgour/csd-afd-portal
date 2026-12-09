import React, { useState, useMemo } from 'react';
import { ShieldCheck, CheckCircle2, Trash2, RefreshCw, Search, CheckSquare, Square } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';


import { useGetOemsQuery, useGetDealersQuery, useGetDealerProductsQuery, useCreateDealerProductMutation, useUpdateDealerProductMutation, useDeleteDealerProductMutation } from '../../redux/api/orgApi.js';
import { useGetProductsQuery } from '../../redux/api/productApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../permissions/roles.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DealerProducts() {
  const { isHindi } = useTranslation();
  const { user } = useAuth();
  const isDealerUser = user?.role === ROLES.DEALER || user?.role === ROLES.DEALER_USER;

  // Selected OEM & Dealer
  const [selectedOemId, setSelectedOemId] = useState('');
  const [selectedDealerId, setSelectedDealerId] = useState(user?.dealerId || '');
  const [toastMessage, setToastMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [mappingToDelete, setMappingToDelete] = useState(null);

  // Queries
  const { data: oems = [], isLoading: loadingOems } = useGetOemsQuery({ active: true });
  const { data: allDealers = [], isLoading: loadingDealers } = useGetDealersQuery({ active: true });
  
  // Filter dealers by selected OEM
  const filteredDealers = useMemo(() => {
    if (!selectedOemId) return allDealers;
    return allDealers.filter((d) => {
      const oem = d.oemId?._id || d.oemId;
      return String(oem) === String(selectedOemId);
    });
  }, [allDealers, selectedOemId]);

  // Load products of selected OEM
  const { data: productsData, isLoading: loadingProducts } = useGetProductsQuery(
    selectedOemId ? { oemId: selectedOemId, status: 'ACTIVE', limit: 100 } : { status: 'ACTIVE', limit: 100 },
    { skip: !selectedOemId && !isDealerUser }
  );
  const products = useMemo(() => productsData?.items || [], [productsData]);

  // Load existing DealerProduct mappings for the selected dealer
  const {
    data: dealerProducts = [],
    isLoading: loadingMappings,
    isFetching: refreshingMappings,
    refetch: refetchMappings,
  } = useGetDealerProductsQuery(
    selectedDealerId ? { dealerId: selectedDealerId } : undefined,
    { skip: !selectedDealerId }
  );

  // Mutations
  const [createDealerProduct, { isLoading: isCreating }] = useCreateDealerProductMutation();
  const [updateDealerProduct, { isLoading: isUpdating }] = useUpdateDealerProductMutation();
  const [deleteDealerProduct, { isLoading: isDeleting }] = useDeleteDealerProductMutation();

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Mapped product ID to DealerProduct object lookup
  const mappingMap = useMemo(() => {
    const map = new Map();
    for (const dp of dealerProducts) {
      const pId = dp.productId?._id || dp.productId;
      if (pId) map.set(String(pId), dp);
    }
    return map;
  }, [dealerProducts]);

  // Handle OEM selection change
  const handleOemChange = (newOemId) => {
    setSelectedOemId(newOemId);
    // If dealer does not belong to new OEM, reset dealer
    const matchingDealer = allDealers.find(
      (d) => String(d.oemId?._id || d.oemId) === String(newOemId)
    );
    setSelectedDealerId(matchingDealer?._id || matchingDealer?.id || '');
  };

  // Toggle authorization mapping for a product
  const handleToggleProduct = async (product) => {
    if (!selectedDealerId) {
      alert('Please select an authorized Dealership first.');
      return;
    }

    const productId = product._id || product.id;
    const existing = mappingMap.get(String(productId));

    try {
      if (existing) {
        // Toggle active status
        const nextActive = !existing.active;
        await updateDealerProduct({
          id: existing._id || existing.id,
          active: nextActive,
        }).unwrap();
        showToast(
          isHindi
            ? `उत्पाद "${product.name}" का प्राधिकरण अब ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} है।`
            : `Product "${product.name}" authorization is now ${nextActive ? 'ACTIVE' : 'INACTIVE'}.`
        );
      } else {
        // Create new DealerProduct mapping
        await createDealerProduct({
          dealerId: selectedDealerId,
          productId: productId,
          active: true,
          availabilityStatus: 'AVAILABLE',
          estimatedDeliveryDays: 15,
        }).unwrap();
        showToast(
          isHindi
            ? `✓ डीलरशिप के लिए उत्पाद "${product.name}" अधिकृत हो गया।`
            : `✓ Product "${product.name}" authorized for dealership.`
        );
      }
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'डीलर-उत्पाद प्राधिकरण अपडेट करने में विफल' : 'Failed to update dealer-product authorization'));
    }
  };

  // Delete mapping
  const confirmDeleteMapping = async () => {
    if (!mappingToDelete) return;
    try {
      await deleteDealerProduct(mappingToDelete._id || mappingToDelete.id).unwrap();
      showToast(isHindi ? 'प्राधिकरण मैपिंग हटा दी गई।' : 'Authorization mapping removed.');
      setMappingToDelete(null);
    } catch (err) {
      alert(err?.data?.message || (isHindi ? 'मैपिंग हटाने में विफल' : 'Failed to delete mapping'));
    }
  };

  const selectedDealer = allDealers.find((d) => String(d._id || d.id) === String(selectedDealerId));
  const selectedOem = oems.find((o) => String(o._id || o.id) === String(selectedOemId));

  // Filtered products list for search
  const displayedProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q));
  }, [products, searchQuery]);

  return (
    <div className="dealer-products-page space-y-6">
      {toastMessage && (
        <div className="portal-toast-fixed" style={{ zIndex: 9999 }}>
          <CheckCircle2 size={18} />
          {toastMessage}
        </div>
      )}

      <PageHeader
        title={isHindi ? 'अधिकृत डीलरशिप उत्पाद मैट्रिक्स (DealerProduct)' : 'Authorized Dealership Product Matrix (DealerProduct)'}
        subtitle={
          isHindi
            ? 'मानक OEM ➔ डीलर ➔ DealerProduct व्यावसायिक पदानुक्रम के अनुसार उत्पाद बिक्री प्राधिकरण प्रबंधित करें'
            : 'Manage product sales authorization according to canonical OEM ➔ Dealer ➔ DealerProduct business hierarchy'
        }
        breadcrumbs={[
          { label: isHindi ? 'नेटवर्क मास्टर' : 'Network Master', href: '/csd/dealers' },
          { label: isHindi ? 'DealerProduct प्राधिकरण' : 'DealerProduct Authorization' },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => refetchMappings()} disabled={refreshingMappings}>
            {refreshingMappings ? <Loader variant="inline" size="sm" className="mr-xs" /> : <RefreshCw size={14} className="mr-xs" />}
            {refreshingMappings ? (isHindi ? 'सिंक हो रहा है...' : 'Syncing...') : (isHindi ? 'प्राधिकरण सिंक करें' : 'Sync Authorizations')}
          </Button>
        }
      />

      {/* SELECTION BAR: OEM ➔ Dealer */}
      <Card
        title={isHindi ? 'पदानुक्रम चयन' : 'Hierarchy Selection'}
        subtitle={isHindi ? 'वाहन मॉडल देखने या अधिकृत करने के लिए निर्माता (OEM) और डीलरशिप चुनें' : 'Select the Manufacturer (OEM) and Dealership to inspect or authorize vehicle models'}
      >
        <div className="grid grid-cols-1 cols-md-2 gap-4">
          <div>
            <label className="form-label">{isHindi ? '1. निर्माता (OEM) चुनें *' : '1. Select Manufacturer (OEM) *'}</label>
            <select
              value={selectedOemId}
              onChange={(e) => handleOemChange(e.target.value)}
              className="form-control"
              disabled={loadingOems}
            >
              <option value="">{isHindi ? '-- OEM / निर्माता चुनें --' : '-- Choose OEM / Manufacturer --'}</option>
              {oems.map((oem) => (
                <option key={oem._id || oem.id} value={oem._id || oem.id}>
                  {oem.name} ({oem.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">{isHindi ? '2. डीलरशिप (शोरूम) चुनें *' : '2. Select Dealership (Showroom) *'}</label>
            <select
              value={selectedDealerId}
              onChange={(e) => setSelectedDealerId(e.target.value)}
              className="form-control"
              disabled={loadingDealers || !selectedOemId}
            >
              <option value="">{isHindi ? '-- डीलरशिप चुनें --' : '-- Choose Dealership --'}</option>
              {filteredDealers.map((d) => (
                <option key={d._id || d.id} value={d._id || d.id}>
                  {d.name} ({d.code}) - {d.city || ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedDealer && (
          <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
            <div>
              <span className="font-semibold text-slate-800">{isHindi ? 'डीलरशिप: ' : 'Dealership: '}</span>
              <strong className="text-brand font-mono">{selectedDealer.name}</strong> ({selectedDealer.code}) •{' '}
              <span>{selectedDealer.city}, {selectedDealer.state}</span>
            </div>
            <div className="text-slate-600">
              {isHindi ? 'सक्रिय अधिकृत मॉडल: ' : 'Active Authorized Models: '}
              <strong className="text-emerald-700">{dealerProducts.filter((dp) => dp.active).length}</strong> / {products.length}
            </div>
          </div>
        )}
      </Card>

      {/* PRODUCT AUTHORIZATION MATRIX */}
      {mappingToDelete && (
        <Card className="mb-3 border-bad">
          <div className="card-header between mb-2">
            <div>
              <h4 className="card-title text-danger">{isHindi ? 'प्राधिकरण मैपिंग निरस्त करें' : 'Revoke Authorization Mapping'}</h4>
              <p className="micro muted">
                {isHindi
                  ? `क्या आप वाकई ${selectedDealer?.name || 'इस डीलर'} के लिए इस उत्पाद मैपिंग को स्थायी रूप से निरस्त करना चाहते हैं?`
                  : `Are you sure you want to permanently revoke this product mapping for ${selectedDealer?.name || 'this dealer'}?`}
              </p>
            </div>
            <div className="row gap-1">
              <Button variant="outline" size="sm" onClick={() => setMappingToDelete(null)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
              <Button variant="danger" size="sm" onClick={confirmDeleteMapping}>{isHindi ? 'निरस्त करने की पुष्टि करें' : 'Confirm Revocation'}</Button>
            </div>
          </div>
        </Card>
      )}

      {selectedDealerId ? (
        <Card
          title={isHindi ? 'वाहन मॉडल प्राधिकरण मैट्रिक्स' : 'Vehicle Model Authorization Matrix'}
          subtitle={
            isHindi
              ? `${selectedDealer?.name || 'इस डीलर'} के लिए डिलीवरी प्राधिकरण देने या निरस्त करने हेतु उत्पादों को चेक या अनचेक करें`
              : `Check or uncheck products to grant or revoke delivery authorization for ${selectedDealer?.name || 'this dealer'}`
          }
          actions={
            <div className="csd-search-wrap">
              <Search size={14} className="csd-search-icon-pos" />
              <input
                type="text"
                placeholder={isHindi ? 'मॉडल, SKU खोजें...' : 'Search models, SKU...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-control"
              />
            </div>
          }
        >
          {loadingProducts || loadingMappings ? (
            <Loader label={isHindi ? 'चयनित डीलर के लिए अधिकृत कैटलॉग लोड हो रहा है' : 'Loading authorized catalog for selected dealer'} />
          ) : displayedProducts.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              {isHindi ? 'इस OEM के अंतर्गत कोई उत्पाद नहीं मिला। कृपया उत्पाद कैटलॉग जांचें।' : 'No products found under this OEM. Please check product catalog.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="data-table-wrapper"><table className="data-table">
                <thead>
                  <tr>
                    <th className="w-12 text-center">{isHindi ? 'प्राधिकरण' : 'Auth'}</th>
                    <th>{isHindi ? 'वाहन मॉडल' : 'Vehicle Model'}</th>
                    <th>{isHindi ? 'SKU / इंडेक्स' : 'SKU / Index'}</th>
                    <th>{isHindi ? 'सीएसडी मूल्य' : 'CSD Price'}</th>
                    <th>{isHindi ? 'उपलब्धता स्थिति' : 'Availability Status'}</th>
                    <th>{isHindi ? 'अनुमानित डिलीवरी' : 'Est. Delivery'}</th>
                    <th className="text-right">{isHindi ? 'कार्रवाई' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="rows-divided ">
                  {displayedProducts.map((prod) => {
                    const pId = prod._id || prod.id;
                    const mapping = mappingMap.get(String(pId));
                    const isAuthorized = mapping && mapping.active;

                    return (
                      <tr
                        key={pId}
                        className={`hover-bg-subtle transition ${
 isAuthorized ? 'bg-ok-faint' : ''
 }`}
                      >
                        <td className="text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleProduct(prod)}
                            className="text-slate-600 hover-text-brand transition"
                            title={isAuthorized ? (isHindi ? 'प्राधिकरण निरस्त करें' : 'Revoke Authorization') : (isHindi ? 'मॉडल अधिकृत करें' : 'Authorize Model')}
                          >
                            {isAuthorized ? (
                              <CheckSquare size={18} className="text-emerald-600" />
                            ) : (
                              <Square size={18} className="text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td>
                          <div className="font-semibold text-slate-900">{prod.name}</div>
                          <div className="text-tiny text-slate-500">{prod.variant || ''}</div>
                        </td>
                        <td className="font-mono text-slate-600">
                          {prod.sku || prod.indexNo || '—'}
                        </td>
                        <td className="font-mono font-bold text-brand">
                          ₹ {(prod.priceToCustomer || prod.price || 0).toLocaleString(locale)}
                        </td>
                        <td>
                          {mapping ? (
                            <span
                              className={`px-2 py-hair rounded text-tiny font-bold ${
 mapping.active
 ? 'bg-ok-soft text-emerald-800'
 : 'bg-muted-soft text-slate-600'
 }`}
                            >
                              {mapping.active ? mapping.availabilityStatus || (isHindi ? 'उपलब्ध' : 'AVAILABLE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xsmall">{isHindi ? 'अधिकृत नहीं' : 'Not Authorized'}</span>
                          )}
                        </td>
                        <td className="font-mono text-slate-600">
                          {mapping ? (isHindi ? `${mapping.estimatedDeliveryDays || 15} दिन` : `${mapping.estimatedDeliveryDays || 15} Days`) : '—'}
                        </td>
                        <td className="text-right">
                          {mapping && (
                            <button
                              type="button"
                              onClick={() => setMappingToDelete(mapping)}
                              className="text-red-500 hover-text-bad p-1 rounded hover-bg-bad-soft transition"
                              title={isHindi ? 'प्राधिकरण रिकॉर्ड हटाएं' : 'Delete Authorization Record'}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table></div>
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <div className="p-8 text-center text-slate-500">
            <ShieldCheck size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="font-medium text-slate-700">{isHindi ? 'कोई डीलरशिप चयनित नहीं' : 'No Dealership Selected'}</p>
            <p className="text-xs text-slate-400 mt-1">
              {isHindi
                ? 'DealerProduct प्राधिकरण देखने या कॉन्फ़िगर करने के लिए ऊपर से OEM और डीलरशिप चुनें।'
                : 'Select an OEM and Dealership above to inspect or configure DealerProduct authorizations.'}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
