import React, { useState, useMemo } from 'react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { Card } from '../../components/common/Card.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Button } from '../../components/common/Button.jsx';
import { useGetAllAdminBannersQuery, useCreateBannerMutation, useUpdateBannerMutation, useToggleBannerStatusMutation, useDeleteBannerMutation } from '../../redux/api/adminApi.js';
import { Plus, Trash2, Edit, CheckCircle2, XCircle, ExternalLink, RefreshCw, AlertTriangle, ArrowUpDown } from 'lucide-react';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function AdminBanners() {
  const { isHindi } = useTranslation();
  const {
    data: banners = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAllAdminBannersQuery();

  const [createBanner, { isLoading: isCreating }] = useCreateBannerMutation();
  const [updateBanner, { isLoading: isUpdating }] = useUpdateBannerMutation();
  const [toggleStatus, { isLoading: isToggling }] = useToggleBannerStatusMutation();
  const [deleteBanner, { isLoading: isDeleting }] = useDeleteBannerMutation();

  const [toast, setToast] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteModalBanner, setDeleteModalBanner] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    imageUrl: '',
    linkUrl: '',
    position: 'forces_header',
    order: 1,
    isActive: true,
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const openCreateModal = () => {
    setEditingBanner(null);
    setFormData({
      name: '',
      imageUrl: '',
      linkUrl: '',
      position: 'forces_header',
      order: (banners?.length || 0) + 1,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (b) => {
    setEditingBanner(b);
    setFormData({
      name: b.name || '',
      imageUrl: b.imageUrl || '',
      linkUrl: b.linkUrl || '',
      position: b.position || 'forces_header',
      order: b.order !== undefined ? b.order : 0,
      isActive: b.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.imageUrl.trim()) {
      showToast(isHindi ? '⚠️ कृपया बैनर का नाम और छवि URL दर्ज करें।' : '⚠️ Please provide banner name and image URL.');
      return;
    }

    try {
      if (editingBanner) {
        await updateBanner({
          id: editingBanner._id || editingBanner.id,
          ...formData,
        }).unwrap();
        showToast(isHindi ? '✓ बैनर सफलतापूर्वक अपडेट किया गया!' : '✓ Banner updated successfully!');
      } else {
        await createBanner(formData).unwrap();
        showToast(isHindi ? '✓ नया बैनर सफलतापूर्वक बनाया गया!' : '✓ New banner created successfully!');
      }
      setModalOpen(false);
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'कार्रवाई विफल रही' : 'Operation failed')));
    }
  };

  const handleToggle = async (b) => {
    try {
      await toggleStatus({
        id: b._id || b.id,
        isActive: !b.isActive,
      }).unwrap();
      showToast(isHindi ? `✓ बैनर "${b.name}" ${!b.isActive ? 'सक्रिय' : 'निष्क्रिय'} किया गया।` : `✓ Banner "${b.name}" ${!b.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'स्थिति बदलने में विफल' : 'Failed to toggle status')));
    }
  };

  const handleDelete = async () => {
    if (!deleteModalBanner) return;
    try {
      await deleteBanner(deleteModalBanner._id || deleteModalBanner.id).unwrap();
      showToast(isHindi ? `✓ बैनर "${deleteModalBanner.name}" सफलतापूर्वक हटाया गया।` : `✓ Banner "${deleteModalBanner.name}" deleted successfully.`);
      setDeleteModalBanner(null);
    } catch (err) {
      showToast('⚠️ ' + (err?.data?.message || err.message || (isHindi ? 'बैनर हटाने में विफल' : 'Failed to delete banner')));
    }
  };

  // Metrics
  const metrics = useMemo(() => {
    const total = banners.length;
    const active = banners.filter((b) => b.isActive).length;
    const headerForces = banners.filter((b) => b.position === 'forces_header').length;
    const heroBanners = banners.filter((b) => b.position === 'home_hero').length;
    return { total, active, headerForces, heroBanners };
  }, [banners]);

  const columns = [
    {
      header: isHindi ? 'पूर्वावलोकन' : 'Preview',
      accessor: 'imageUrl',
      render: (row) => (
        <div className="banner-thumb-container">
          <img
            src={row.imageUrl}
            alt={row.name}
            className="banner-thumb-img"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      ),
    },
    {
      header: isHindi ? 'बैनर का नाम' : 'Banner Name',
      accessor: 'name',
      render: (row) => (
        <div>
          <strong className="portal-profile-name">{row.name}</strong>
          {row.linkUrl && (
            <div className="portal-subtext-muted fs-xs mt-xs">
              <a
                href={row.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="portal-link-brand flex-align-center-gap-xs"
              >
                <span>{isHindi ? 'लिंक लक्ष्य' : 'Link Target'}</span> <ExternalLink size={11} />
              </a>
            </div>
          )}
        </div>
      ),
    },
    {
      header: isHindi ? 'स्थान / स्लॉट' : 'Placement / Slot',
      accessor: 'position',
      render: (row) => {
        const isHeader = row.position === 'forces_header';
        const isHero = row.position === 'home_hero';
        const label = isHeader
          ? (isHindi ? 'शीर्ष हेडर सेना लोगो' : 'Top Header Forces')
          : isHero
            ? (isHindi ? 'होम हीरो स्लाइडर' : 'Home Hero Slider')
            : row.position;
        return (
          <span className={`badge-pill badge-sm ${isHeader ? 'badge-info-subtle' : isHero ? 'badge-success-subtle-sm' : 'badge-slate-subtle-sm'}`}>
            {label}
          </span>
        );
      },
    },
    {
      header: isHindi ? 'प्रदर्शन क्रम' : 'Display Order',
      accessor: 'order',
      render: (row) => (
        <div className="flex-align-center-gap-xs font-semibold">
          <ArrowUpDown size={13} className="text-muted" />
          <span>#{row.order || 0}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'isActive',
      render: (row) =>
        row.isActive ? (
          <span className="badge-active-pill">
            <CheckCircle2 size={12} /> {isHindi ? 'सक्रिय' : 'Active'}
          </span>
        ) : (
          <span className="badge-inactive-pill">
            <XCircle size={12} /> {isHindi ? 'निष्क्रिय' : 'Inactive'}
          </span>
        ),
    },
    {
      header: isHindi ? 'कार्रवाई' : 'Actions',
      accessor: 'actions',
      render: (row) => (
        <div className="portal-flex-wrap-gap-xs flex-align-center-gap-xs">
          <Button
            size="sm"
            variant="outline"
            className={row.isActive ? 'btn-toggle-inactive' : 'btn-toggle-active'}
            onClick={() => handleToggle(row)}
            title={isHindi ? 'सक्रिय प्रदर्शन टॉगल करें' : 'Toggle active display'}
          >
            {row.isActive ? (isHindi ? 'निष्क्रिय करें' : 'Deactivate') : (isHindi ? 'सक्रिय करें' : 'Activate')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="btn-action-edit-pill"
            onClick={() => openEditModal(row)}
            title={isHindi ? 'बैनर विवरण संपादित करें' : 'Edit Banner Details'}
          >
            <Edit size={13} className="mr-xs" /> {isHindi ? 'संपादित करें' : 'Edit'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="btn-action-delete-pill"
            onClick={() => setDeleteModalBanner(row)}
            title={isHindi ? 'बैनर हटाएं' : 'Delete Banner'}
          >
            <Trash2 size={13} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="admin-banners-page pb-3xl">
      {toast && (
        <div className="director-toast">
          <CheckCircle2 size={18} />
          {toast}
        </div>
      )}

      <PageHeader
        title={isHindi ? 'बैनर एवं सेना लोगो प्रबंधन' : 'Banner & Forces Logo Management'}
        subtitle={isHindi ? 'सार्वजनिक स्टोरफ्रंट और हेडर में प्रदर्शित होने वाले डायनामिक बैनर ग्राफ़िक्स और सशस्त्र बल लोगो प्रबंधित करें' : 'Manage dynamic banner graphics and Armed Forces logos rendered across the public storefront and header'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'बैनर' : 'Banners' },
        ]}
        actions={
          <div className="portal-flex-align-center-gap-sm">
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus size={14} className="mr-xs" /> {isHindi ? 'बैनर जोड़ें' : 'Add Banner'}
            </Button>
          </div>
        }
      />

      {/* METRICS */}
      <div className="csd-kpi-grid">
        <StatCard
          title={isHindi ? 'कुल बैनर' : 'Total Banners'}
          value={String(metrics.total)}
          subtitle={isHindi ? 'सभी पंजीकृत ग्राफ़िक्स' : 'All registered graphics'}
          isPositive={true}
        />
        <StatCard
          title={isHindi ? 'साइट पर सक्रिय' : 'Active On Site'}
          value={String(metrics.active)}
          subtitle={isHindi ? 'वर्तमान में आगंतुकों को दृश्यमान' : 'Currently visible to visitors'}
          isPositive={metrics.active > 0}
        />
        <StatCard
          title={isHindi ? 'हेडर सेना लोगो' : 'Forces Header Logos'}
          value={String(metrics.headerForces)}
          subtitle={isHindi ? 'शीर्ष नेविगेशन बार में प्रदर्शित' : 'Rendered in top navigation bar'}
          isPositive={true}
        />
        <StatCard
          title={isHindi ? 'होम हीरो स्लाइडर' : 'Home Hero Sliders'}
          value={String(metrics.heroBanners)}
          subtitle={isHindi ? 'होम बैकग्राउंड स्लाइडर में प्रदर्शित' : 'Rendered in home background slider'}
          isPositive={true}
        />
      </div>

      {/* MAIN BANNER LIST CARD */}
      <Card
        title={isHindi ? 'पोर्टल बैनर एवं प्लेसमेंट निर्देशिका' : 'Portal Banners & Placement Directory'}
        actions={
          <span className="portal-subtext-muted fs-sm">
            {isHindi ? `${banners.length} बैनर कॉन्फ़िगर किए गए` : `${banners.length} banners configured`}
          </span>
        }
      >
        <DataTable
          columns={columns}
          data={banners}
          loading={isLoading}
          emptyText={isHindi ? "कोई बैनर नहीं मिला। नया बनाने के लिए 'बैनर जोड़ें' पर क्लिक करें।" : "No banners found. Click 'Add Banner' to create one."}
        />
      </Card>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <Card
          className="mt-4 border-accent"
          title={editingBanner ? (isHindi ? `बैनर संपादित करें: ${editingBanner.name}` : `Edit Banner: ${editingBanner.name}`) : (isHindi ? 'नया बैनर जोड़ें' : 'Add New Banner')}
          subtitle={isHindi ? 'डायनामिक पोर्टल प्रदर्शन के लिए छवि URL/पथ और प्लेसमेंट सेटिंग्स दर्ज करें' : 'Enter image URL/path and placement settings for dynamic portal display'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          }
        >
          <form onSubmit={handleFormSubmit} className="director-modal-form">
            <div className="form-field">
              <label className="form-label">
                {isHindi ? 'बैनर का नाम:' : 'Banner Name:'} <span className="doc-upload-required-star">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Indian Army / Republic Day Special / Hero Banner 1"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="form-control"
              />
            </div>

            <div className="form-field">
              <label className="form-label">
                {isHindi ? 'छवि URL या पथ (जैसे /assets/home_page.png या https://...):' : 'Image URL or Path (e.g. /assets/home_page.png or https://...):'} <span className="doc-upload-required-star">*</span>
              </label>
              <input
                type="text"
                placeholder="/assets/home_page.png or https://.../banner.png"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                required
                className="form-control"
              />
            </div>

            {/* LIVE PREVIEW BOX */}
            {formData.imageUrl && (
              <div className="banner-preview-box mb-sm">
                <div className="portal-subtext-muted fs-xs mb-xs">
                  {isHindi ? 'लाइव छवि पूर्वावलोकन' : 'Live Image Preview'}
                </div>
                <img
                  src={formData.imageUrl}
                  alt={isHindi ? 'पूर्वावलोकन' : 'Preview'}
                  className="banner-preview-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}

            <div className="checkout-form-row-2 mb-sm">
              <div>
                <label className="form-label">
                  {isHindi ? 'स्थान / स्लॉट:' : 'Position / Slot:'}
                </label>
                <select
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="form-control"
                >
                  <option value="forces_header">{isHindi ? 'शीर्ष हेडर सेना लोगो' : 'Top Header Forces Logo'}</option>
                  <option value="home_hero">{isHindi ? 'होम हीरो स्लाइडर' : 'Home Hero Slider'}</option>
                  <option value="home_footer">{isHindi ? 'होम फ़ुटर बैनर' : 'Home Footer Banner'}</option>
                  <option value="general">{isHindi ? 'सामान्य / वैश्विक' : 'General / Global'}</option>
                </select>
              </div>

              <div>
                <label className="form-label">
                  {isHindi ? 'प्रदर्शन क्रम:' : 'Display Order:'}
                </label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value, 10) || 0 })}
                  className="form-control"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">
                {isHindi ? 'गंतव्य लिंक URL (वैकल्पिक):' : 'Destination Link URL (Optional):'}
              </label>
              <input
                type="text"
                placeholder="e.g. /products?cat=car or https://..."
                value={formData.linkUrl}
                onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                className="form-control"
              />
            </div>

            <div className="flex-align-center-gap-sm mb-md">
              <input
                type="checkbox"
                id="isActiveCheckbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="checkbox-sm"
              />
              <label htmlFor="isActiveCheckbox" className="label-checkbox">
                {isHindi ? 'सार्वजनिक स्टोरफ्रंट पर बैनर तुरंत सक्षम करें' : 'Enable banner on public storefront immediately'}
              </label>
            </div>

            <div className="portal-flex-end gap-sm">
              <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isCreating || isUpdating}
              >
                {isCreating || isUpdating ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : editingBanner ? (isHindi ? 'बदलाव सहेजें' : 'Save Changes') : (isHindi ? 'बैनर बनाएं' : 'Create Banner')}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* DELETE CONFIRM INLINE CARD */}
      {deleteModalBanner && (
        <Card
          className="mt-4 border-bad"
          title={isHindi ? `हटाने की पुष्टि करें: "${deleteModalBanner.name}"` : `Confirm Deletion: "${deleteModalBanner.name}"`}
          subtitle={isHindi ? 'यह ग्राफ़िक पोर्टल पर दिखना तुरंत बंद हो जाएगा' : 'This graphic will immediately stop appearing on the portal'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setDeleteModalBanner(null)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          }
        >
          <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200 text-sm mb-3">
            <AlertTriangle size={24} className="text-red-600 flex-shrink-0" />
            <p className="text-red-800 m-0">
              {isHindi
                ? 'क्या आप वाकई इस डायनामिक बैनर को सक्रिय पोर्टल रोटेशन से स्थायी रूप से हटाना चाहते हैं?'
                : 'Are you sure you want to permanently remove this dynamic banner from active portal rotations?'}
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={() => setDeleteModalBanner(null)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? (isHindi ? 'हटाया जा रहा है...' : 'Deleting...') : (isHindi ? 'हटाने की पुष्टि करें' : 'Confirm Delete')}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
