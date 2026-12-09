import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, SearchX, RefreshCw, CloudOff } from 'lucide-react';
import Button from './Button.jsx';
import { useTranslation } from '../../i18n/index.js';

export const UnavailableState = ({ title, text, onRetry }) => {
  const { isHindi } = useTranslation();
  return (
    <div className="state" role="alert">
      <CloudOff aria-hidden size={36} />
      <h2>{title || (isHindi ? 'उपलब्ध नहीं है' : 'Not available')}</h2>
      <p>{text || (isHindi ? 'यह जानकारी अभी उपलब्ध नहीं है। कृपया बाद में पुनः प्रयास करें।' : 'This information is not available right now. Please try again later.')}</p>
      {onRetry && <button className="btn" onClick={onRetry}>{isHindi ? 'पुनः प्रयास करें' : 'Try again'}</button>}
    </div>
  );
};

export const InlineNote = ({ children }) => <p className="muted" role="status">{children}</p>;

export const HomeLink = () => {
  const { isHindi } = useTranslation();
  return <Link className="btn" to="/">{isHindi ? 'होम पेज पर जाएं' : 'Go to home'}</Link>;
};

export function EmptyState({
  title,
  message,
  icon: Icon = SearchX,
  action,
  className = ''
}) {
  const { isHindi } = useTranslation();
  return (
    <div className={`panel state-box ${className}`}>
      <Icon size={44} className="text-muted" aria-hidden="true" />
      <h3 className="state-title">{title || (isHindi ? 'कोई अभिलेख नहीं मिला' : 'No records found')}</h3>
      <p className="state-message muted small">{message || (isHindi ? 'अभी दिखाने के लिए कोई आइटम उपलब्ध नहीं है।' : 'There are no items available to display right now.')}</p>
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
  className = ''
}) {
  const { isHindi } = useTranslation();
  return (
    <div className={`panel state-box state-error ${className}`} role="alert">
      <AlertTriangle size={44} className="text-danger" aria-hidden="true" />
      <h3 className="state-title">{title || (isHindi ? 'डेटा लोड करने में असमर्थ' : 'Unable to load data')}</h3>
      <p className="state-message muted small">{message || (isHindi ? 'यह जानकारी प्राप्त करते समय सर्वर में अनपेक्षित त्रुटि हुई।' : 'An unexpected server error occurred while retrieving this information.')}</p>
      {onRetry && (
        <Button variant="outline" icon={RefreshCw} onClick={onRetry}>
          {isHindi ? 'पुनः प्रयास करें' : 'Try Again'}
        </Button>
      )}
    </div>
  );
}
