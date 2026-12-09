import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

import { useGetKbArticleByIdQuery } from '../../redux/api/ticketApi';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskArticleDetail = () => {
  const { isHindi, locale } = useTranslation();
  const { id } = useParams();
  const { data: article, isLoading: loading } = useGetKbArticleByIdQuery(id);
  const [voted, setVoted] = useState(false);

  const handleVote = () => {
    if (voted || !article) return;
    setVoted(true);
  };

  if (loading) return <Loader label={isHindi ? 'ज्ञान आधार SOP और नीति संदर्भ लोड हो रहे हैं...' : 'Loading Knowledge Base SOP and policy references...'} />;
  if (!article) return <div className="alert alert-danger">{isHindi ? 'ज्ञान आधार लेख नहीं मिला।' : 'Knowledge Base Article not found.'}</div>;

  return (
    <div className="helpdesk-article-detail">
      <PageHeader
        title={article.title}
        subtitle={`${isHindi ? 'श्रेणी:' : 'Category:'} ${article.category || (isHindi ? 'सामान्य' : 'General')} • ${isHindi ? 'स्थिति:' : 'Status:'} ${article.status || 'PUBLISHED'}`}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'ज्ञान आधार' : 'Knowledge Base', href: '/helpdesk/knowledge-base' },
          { label: article.title },
        ]}
        actions={
          <Link to="/helpdesk/knowledge-base">
            <Button variant="outline" size="sm">{isHindi ? 'लेखों पर वापस जाएं' : 'Back to Articles'}</Button>
          </Link>
        }
      />

      <div className="helpdesk-article-detail-grid">
        <div className="portal-flex-col-gap-md">
          <Card>
            <div className="helpdesk-article-full-content">
              {article.content}
            </div>
          </Card>

          <Card>
            <div className="portal-flex-between-center">
              <div>
                <h4 className="helpdesk-feedback-title">{isHindi ? 'क्या यह SOP या मार्गदर्शन उपयोगी था?' : 'Was this SOP or guidance helpful?'}</h4>
                <p className="portal-subtext-muted">
                  {isHindi ? 'आपकी प्रतिक्रिया सटीक समाधान टेम्पलेट्स बनाए रखने में मदद करती है।' : 'Your feedback helps maintain accurate resolution templates.'}
                </p>
              </div>
              <div className="portal-flex-gap-sm">
                <Button
                  variant={voted ? 'success' : 'outline'}
                  size="sm"
                  onClick={handleVote}
                  disabled={voted}
                >
                  {voted ? (isHindi ? '✓ प्रतिक्रिया दर्ज' : '✓ Feedback Logged') : (isHindi ? '👍 हाँ, उपयोगी' : '👍 Yes, Helpful')}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="portal-flex-col-gap-md">
          <Card>
            <h4 className="helpdesk-sidebar-heading">{isHindi ? 'लेख जानकारी' : 'Article Information'}</h4>
            <div className="portal-flex-col-gap-xs small">
              <div><b>{isHindi ? 'प्रकार:' : 'Type:'}</b> {article.type || 'FAQ'}</div>
              <div><b>{isHindi ? 'श्रेणी:' : 'Category:'}</b> {article.category || (isHindi ? 'सामान्य' : 'General')}</div>
              <div><b>{isHindi ? 'संस्करण:' : 'Version:'}</b> v{article.version || 1}</div>
              <div><b>{isHindi ? 'निर्मित:' : 'Created:'}</b> {article.createdAt ? new Date(article.createdAt).toLocaleDateString(locale) : '-'}</div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HelpdeskArticleDetail;
