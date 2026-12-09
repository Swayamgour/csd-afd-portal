import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { SearchInput } from '../../components/common/SearchInput';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';

import { useGetKbArticlesQuery, useCreateKbArticleMutation } from '../../redux/api/ticketApi';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskKnowledgeBase = () => {
  const { isHindi } = useTranslation();
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newArticle, setNewArticle] = useState({ title: '', category: 'Payment', content: '', tags: '' });
  const [successMsg, setSuccessMsg] = useState('');

  const { data: articlesData, isLoading: loading, isFetching, refetch } = useGetKbArticlesQuery(
    query ? { q: query } : undefined
  );
  const [createKbArticle, { isLoading: isPublishing }] = useCreateKbArticleMutation();

  const articles = Array.isArray(articlesData)
    ? articlesData
    : Array.isArray(articlesData?.items)
    ? articlesData.items
    : [];

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    try {
      await createKbArticle({
        title: newArticle.title,
        category: newArticle.category,
        content: newArticle.content,
        keywords: newArticle.tags.split(',').map((t) => t.trim()).filter(Boolean),
        status: 'PUBLISHED',
      }).unwrap();

      setShowCreateModal(false);
      setNewArticle({ title: '', category: 'Payment', content: '', tags: '' });
      setSuccessMsg(isHindi ? 'ज्ञान आधार लेख लिखा गया और स्टाफ भंडार में प्रकाशित किया गया।' : 'Knowledge Base article authored and published into staff repository.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'लेख प्रकाशित करने में विफल' : 'Failed to author article'));
    }
  };

  const filteredArticles = selectedCat === 'ALL'
    ? articles
    : articles.filter((a) => a.category === selectedCat);

  return (
    <div className="helpdesk-kb-page">
      <PageHeader
        title={isHindi ? 'ज्ञान आधार भंडार (Knowledge Base)' : 'Knowledge Base Repository'}
        subtitle={isHindi ? 'मानक संचालन प्रक्रियाएं, नीति दिशानिर्देश और नागरिक समाधान टेम्पलेट्स' : 'Standard operating procedures, policy guidelines, and citizen resolution templates'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'ज्ञान आधार' : 'Knowledge Base' },
        ]}
        actions={
          <div className="portal-flex-gap-sm">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {isHindi ? 'रीफ्रेश' : 'Refresh'}
            </Button>
            <Button onClick={() => setShowCreateModal(true)}>{isHindi ? '+ नया लेख प्रकाशित करें' : '+ Publish New Article'}</Button>
          </div>
        }
      />

      {successMsg && (
        <div className="alert alert-success mb-md">✓ {successMsg}</div>
      )}

      {/* TOP SEARCH HERO */}
      <Card className="helpdesk-kb-hero-card">
        <div className="helpdesk-kb-hero-inner">
          <h3 className="helpdesk-kb-hero-title">{isHindi ? 'आज हम नागरिक की सहायता कैसे कर सकते हैं?' : 'How can we assist the citizen today?'}</h3>
          <p className="helpdesk-kb-hero-sub">
            {isHindi ? 'एएफडी पात्रता, SBI ePay UTR मिलान और डिलीवरी SOP पर सत्यापित लेख खोजें।' : 'Search verified articles on AFD entitlements, SBI ePay UTR reconciliation, and delivery SOPs.'}
          </p>
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isHindi ? 'कीवर्ड लिखें जैसे चालान, चेसिस, रैंक सीमा, सीएसडी अधिभार...' : 'Type keyword e.g. Challan, Chassis, Rank Ceiling, CSD Surcharge...'}
          />
        </div>
      </Card>

      {/* ARTICLE GRID */}
      {loading ? (
        <Loader label={isHindi ? 'प्रमाणित संचालन दिशानिर्देश लोड हो रहे हैं...' : 'Loading certified operating guidelines...'} />
      ) : filteredArticles.length === 0 ? (
        <Card>
          <p className="csd-notif-empty">
            {isHindi ? 'आपकी खोज से कोई लेख मेल नहीं खाता। कीवर्ड बदलें या नया लेख प्रकाशित करें।' : 'No articles match your criteria. Try adjusting keywords or publish an article.'}
          </p>
        </Card>
      ) : (
        <div className="helpdesk-kb-grid">
          {filteredArticles.map((art) => (
            <Card key={art._id || art.id}>
              <div className="portal-flex-between mb-xs">
                <span className="badge csd-badge-notif">
                  {art.category || (isHindi ? 'सामान्य' : 'General')}
                </span>
                <span className="csd-notif-date">
                  v{art.version || 1}
                </span>
              </div>
              <h4 className="helpdesk-article-card-title">
                <Link to={`/helpdesk/knowledge-base/${art._id || art.id}`} className="helpdesk-article-link">
                  {art.title}
                </Link>
              </h4>
              <p className="helpdesk-article-snippet">
                {art.content ? art.content.slice(0, 140) + '...' : (isHindi ? 'संचालन दिशानिर्देश एवं शिकायत प्रोटोकॉल।' : 'Operating guidelines & grievance protocols.')}
              </p>
              <div className="helpdesk-article-footer">
                <span className="sla-compliant-text">
                  {isHindi ? 'स्थिति:' : 'Status:'} {art.status || 'PUBLISHED'}
                </span>
                <Link to={`/helpdesk/knowledge-base/${art._id || art.id}`}>
                  <Button variant="outline" size="sm">{isHindi ? 'लेख पढ़ें →' : 'Read Article →'}</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* CREATE ARTICLE INLINE SECTION */}
      {showCreateModal && (
        <Card
          className="mt-4 border-accent"
          title={isHindi ? 'ज्ञान लेख तैयार करें' : 'Author Knowledge Article'}
          subtitle={isHindi ? 'लाभार्थियों के लिए मानक संचालन प्रक्रिया और समस्या निवारण मार्गदर्शिका' : 'Standard Operating Procedure & Troubleshooting Guide for Beneficiaries'}
          headerAction={
            <Button variant="outline" size="sm" onClick={() => setShowCreateModal(false)}>
              {isHindi ? 'रद्द करें' : 'Cancel'}
            </Button>
          }
        >
          <form onSubmit={handleCreateArticle} className="space-y-4">
            <Input
              label={isHindi ? 'लेख शीर्षक' : 'Article Title'}
              placeholder="e.g. Procedure for Manual UTR Reconciliation with SBI ePay"
              value={newArticle.title}
              onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
              required
            />
            <Select
              label={isHindi ? 'श्रेणी' : 'Category'}
              value={newArticle.category}
              onChange={(e) => setNewArticle({ ...newArticle, category: e.target.value })}
              options={[
                { value: 'Payment', label: isHindi ? 'भुगतान एवं ट्रेजरी' : 'Payment & Treasury' },
                { value: 'Eligibility', label: isHindi ? 'पात्रता एवं वेतन स्तर' : 'Eligibility & Pay Levels' },
                { value: 'Demands', label: isHindi ? 'मांग अनुमोदन एवं स्वीकृति' : 'Demand Approval & Sanction' },
                { value: 'Delivery', label: isHindi ? 'डीलर डिलीवरी एवं निरीक्षण' : 'Dealer Delivery & Inspection' },
                { value: 'Technical', label: isHindi ? 'तकनीकी एवं सिस्टम गेटवे' : 'Technical & System Gateway' },
              ]}
            />
            <div className="form-field">
              <label className="form-label">{isHindi ? 'लेख सामग्री / SOP चरण' : 'Article Content / SOP Steps'}</label>
              <textarea
                rows={6}
                className="form-control"
                placeholder={isHindi ? 'मूल कारण, समाधान के मानक चरण, नागरिक सलाह और एस्केलेशन ट्रिगर्स का विवरण दें...' : 'Detail the root cause, standard steps for resolution, citizen advice, and escalation triggers...'}
                value={newArticle.content}
                onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
                required
              />
            </div>
            <Input
              label={isHindi ? 'खोज कीवर्ड (कॉमा से अलग किए गए)' : 'Search Keywords (comma separated)'}
              placeholder="utr, challan, sbi epay, double debit"
              value={newArticle.tags}
              onChange={(e) => setNewArticle({ ...newArticle, tags: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button variant="outline" type="button" onClick={() => setShowCreateModal(false)}>
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button type="submit" loading={isPublishing}>
                {isHindi ? 'भंडार में प्रकाशित करें' : 'Publish to Repository'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export default HelpdeskKnowledgeBase;
