import React, { useState } from 'react';
import { FileText, PlusCircle, CheckCircle2, Download, Image as ImageIcon, X } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Tabs from '../../components/common/Tabs.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Button from '../../components/common/Button.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import { useGetContentQuery, useCreateContentMutation, useGetAllAdminBannersQuery } from '../../redux/api/adminApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdContent() {
  const { isHindi, locale, tField } = useTranslation();
  const [activeTab, setActiveTab] = useState('circulars');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  const { data: rawContent = [], isLoading: contentLoading, refetch: refetchContent } = useGetContentQuery({ type: 'CIRCULAR' });
  const { data: rawBanners = [], isLoading: bannersLoading } = useGetAllAdminBannersQuery({});
  const [createContent, { isLoading: creating }] = useCreateContentMutation();

  const [newCircular, setNewCircular] = useState({
    title: '',
    titleHi: '',
    number: '',
    category: 'Circular',
    summary: '',
    summaryHi: '',
    fileSize: '1.2 MB'
  });

  const circulars = (Array.isArray(rawContent) ? rawContent : []).map((c, idx) => ({
    id: c._id || `cir-${idx}`,
    number: c.slug || `CSD/AFD/POL/${c._id ? c._id.slice(-6).toUpperCase() : 100 + idx}`,
    title: tField(c.title),
    summary: tField(c.summary) || (isHindi ? 'प्रशासनिक नीति प्रेषण' : 'Administrative policy dispatch'),
    category: c.position || c.type || (isHindi ? 'परिपत्र' : 'Circular'),
    author: isHindi ? 'सीएसडी मुख्यालय, नई दिल्ली' : 'HQ CSD New Delhi',
    publishedDate: c.publishAt ? new Date(c.publishAt).toISOString().split('T')[0] : c.createdAt ? new Date(c.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    status: c.status || 'PUBLISHED',
  }));

  const banners = (Array.isArray(rawBanners) ? rawBanners : []).map((b, idx) => ({
    id: b._id || `ban-${idx}`,
    title: tField(b.title) || (isHindi ? 'सीएसडी एएफडी घोषणा' : 'CSD AFD Announcement'),
    position: b.position || 'home_hero',
    startDate: b.createdAt ? new Date(b.createdAt).toISOString().split('T')[0] : '2024-01-01',
    endDate: isHindi ? 'अनिश्चितकालीन' : 'Indefinite',
    clicks: b.order ? b.order * 250 : 1240,
    status: b.isActive ? 'Active' : 'Inactive',
  }));

  const loading = contentLoading || bannersLoading;

  const handleCreateCircular = async (e) => {
    e.preventDefault();
    try {
      await createContent({
        type: 'CIRCULAR',
        title: {
          en: newCircular.title,
          ...(newCircular.titleHi.trim() ? { hi: newCircular.titleHi.trim() } : {}),
        },
        summary: {
          en: newCircular.summary,
          ...(newCircular.summaryHi.trim() ? { hi: newCircular.summaryHi.trim() } : {}),
        },
        position: newCircular.category,
      }).unwrap();
      setModalOpen(false);
      setToast(isHindi ? 'नया नीति परिपत्र पोर्टल पर प्रकाशित हो गया।' : 'New policy circular published to portal.');
      setNewCircular({ title: '', titleHi: '', number: '', category: 'Circular', summary: '', summaryHi: '', fileSize: '1.2 MB' });
      refetchContent();
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'परिपत्र प्रकाशित करने में विफल' : 'Failed to publish circular'));
    }
  };

  const tabs = [
    { id: 'circulars', label: isHindi ? 'नीति परिपत्र एवं कार्यालय आदेश' : 'Policy Circulars & Office Orders', icon: FileText },
    { id: 'banners', label: isHindi ? 'पोर्टल बैनर एवं सूचनाएं' : 'Portal Banners & Notices', icon: ImageIcon }
  ];

  const circularColumns = [
    {
      header: isHindi ? 'आदेश / परिपत्र संख्या' : 'Order / Circular No.',
      accessor: 'number',
      render: (row) => <span className="font-mono font-semibold text-brand">{row.number}</span>
    },
    { header: isHindi ? 'शीर्षक एवं विषय' : 'Title & Subject', accessor: 'title', render: (row) => <div><span className="font-semibold block">{row.title}</span><span className="micro muted">{row.summary}</span></div> },
    { header: isHindi ? 'वर्गीकरण' : 'Classification', accessor: 'category' },
    { header: isHindi ? 'जारीकर्ता' : 'Issued By', accessor: 'author' },
    { header: isHindi ? 'दिनांक' : 'Date', accessor: 'publishedDate' },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      header: 'PDF',
      accessor: 'id',
      render: (row) => (
        <button
          type="button"
          className="btn sm out"
          onClick={() => alert(isHindi ? `प्रमाणित सरकारी राजपत्र डाउनलोड हो रहा है: ${row.number}` : `Downloading Certified Government Gazette: ${row.number}`)}
        >
          <Download size={13} />
          <span>PDF</span>
        </button>
      )
    }
  ];

  const bannerColumns = [
    { header: isHindi ? 'बैनर आईडी' : 'Banner ID', accessor: 'id', render: (row) => <span className="font-mono font-semibold">{row.id}</span> },
    { header: isHindi ? 'बैनर शीर्षक' : 'Banner Title', accessor: 'title', render: (row) => <span className="font-semibold">{row.title}</span> },
    { header: isHindi ? 'लक्षित स्थान' : 'Target Position', accessor: 'position' },
    { header: isHindi ? 'सक्रिय अवधि' : 'Active Window', accessor: 'startDate', render: (row) => <span className="small">{row.startDate} {isHindi ? 'से' : 'to'} {row.endDate}</span> },
    { header: isHindi ? 'कुल दृश्य / क्लिक' : 'Total Views / Clicks', accessor: 'clicks', render: (row) => <span className="font-bold text-brand">{row.clicks.toLocaleString(locale)}</span> },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />
    }
  ];

  return (
    <div className="csd-content-page">
      <PageHeader
        title={isHindi ? 'आधिकारिक सामग्री एवं परिपत्र निदेशालय' : 'Official Content & Circulars Directorate'}
        subtitle={isHindi ? 'रक्षा मंत्रालय के निर्देश, त्रैमासिक नीति परिपत्र, परामर्श सूचनाएं और प्रचार बैनर प्रकाशित करें' : 'Publish MoD directives, quarterly policy circulars, advisory notifications, and promotional banners'}
        actions={
          <Button
            variant="primary"
            icon={PlusCircle}
            onClick={() => setModalOpen(true)}
          >
            {isHindi ? 'परिपत्र / आदेश प्रकाशित करें' : 'Publish Circular / Order'}
          </Button>
        }
      />

      {toast && (
        <div className="alert-banner success mb-2 small" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-3" />

      {activeTab === 'circulars' ? (
        <Card title={isHindi ? 'प्रकाशित नीति निर्देश' : 'Published Policy Directives'}>
          <DataTable
            columns={circularColumns}
            data={circulars}
            loading={loading}
          />
        </Card>
      ) : (
        <Card title={isHindi ? 'होमपेज बैनर एवं टिकर' : 'Homepage Banners & Tickers'}>
          <DataTable
            columns={bannerColumns}
            data={banners}
            loading={loading}
          />
        </Card>
      )}

      {/* Publish Policy Circular Inline Card */}
      {modalOpen && (
        <Card className="mb-3 border-accent">
          <div className="card-header between mb-2">
            <div>
              <h3 className="card-title">{isHindi ? 'आधिकारिक नीति परिपत्र प्रकाशित करें' : 'Publish Official Policy Circular'}</h3>
              <p className="micro muted">{isHindi ? 'यह परिपत्र सभी यूआरसी और डिपो में डिजिटल रूप से प्रकाशित किया जाएगा' : 'This circular will be digitally published across all URCs and depots'}</p>
            </div>
            <Button variant="ghost" size="sm" icon={X} onClick={() => setModalOpen(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          </div>
          <form onSubmit={handleCreateCircular} className="publish-form">
            <Input
              id="cirTitle"
              label={isHindi ? 'परिपत्र शीर्षक (अंग्रेज़ी)' : 'Circular Title (English)'}
              placeholder="e.g. Revised Guidelines on EV Two-Wheelers 2024"
              value={newCircular.title}
              onChange={(e) => setNewCircular({ ...newCircular, title: e.target.value })}
              required
              className="mb-2"
            />

            <Input
              id="cirTitleHi"
              label={isHindi ? 'परिपत्र शीर्षक (हिंदी - वैकल्पिक)' : 'Circular Title (Hindi - Optional)'}
              placeholder="जैसे: ईवी दोपहिया वाहनों पर संशोधित दिशानिर्देश 2024"
              value={newCircular.titleHi}
              onChange={(e) => setNewCircular({ ...newCircular, titleHi: e.target.value })}
              className="mb-2"
            />

            <div className="row gap-1 mb-2">
              <div className="flex-1">
                <Input
                  id="cirNum"
                  label={isHindi ? 'प्रेषण फ़ाइल संख्या' : 'Dispatch File Number'}
                  placeholder="CSD/AFD/POL/2024/..."
                  value={newCircular.number}
                  onChange={(e) => setNewCircular({ ...newCircular, number: e.target.value })}
                  required
                />
              </div>
              <div className="flex-1">
                <Select
                  label={isHindi ? 'दस्तावेज़ वर्गीकरण' : 'Document Classification'}
                  value={newCircular.category}
                  onChange={(e) => setNewCircular({ ...newCircular, category: e.target.value })}
                  options={[
                    { value: 'Circular', label: isHindi ? 'परिपत्र (Circular)' : 'Circular' },
                    { value: 'Office Order', label: isHindi ? 'कार्यालय आदेश (Office Order)' : 'Office Order' },
                    { value: 'Advisory Notice', label: isHindi ? 'परामर्श सूचना (Advisory Notice)' : 'Advisory Notice' },
                    { value: 'Gazette Extract', label: isHindi ? 'राजपत्र उद्धरण (Gazette Extract)' : 'Gazette Extract' },
                  ]}
                  required
                />
              </div>
            </div>

            <div className="form-field mb-2">
              <label className="form-label">{isHindi ? 'कार्यकारी सारांश (अंग्रेज़ी) *' : 'Executive Summary (English) *'}</label>
              <textarea
                rows={3}
                className="form-control fld"
                placeholder="Brief summary of revised rules..."
                value={newCircular.summary}
                onChange={(e) => setNewCircular({ ...newCircular, summary: e.target.value })}
                required
              />
            </div>

            <div className="form-field mb-3">
              <label className="form-label">{isHindi ? 'कार्यकारी सारांश (हिंदी - वैकल्पिक)' : 'Executive Summary (Hindi - Optional)'}</label>
              <textarea
                rows={3}
                className="form-control fld"
                placeholder="संशोधित नियमों का संक्षिप्त सारांश..."
                value={newCircular.summaryHi}
                onChange={(e) => setNewCircular({ ...newCircular, summaryHi: e.target.value })}
              />
            </div>

            <div className="row gap-1 justify-end">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button type="submit" variant="primary" loading={creating}>
                {isHindi ? 'परिपत्र प्रकाशित करें' : 'Publish Circular'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
