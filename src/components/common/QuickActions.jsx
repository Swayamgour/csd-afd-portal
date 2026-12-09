import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

/**
 * Row of big, icon-led shortcuts shown at the top of a dashboard.
 * actions: [{ label, labelHi, hint, hintHi, to, icon: LucideIcon, tone?: 'brand'|'success'|'warning'|'danger'|'info' }]
 */
export function QuickActions({ title, actions = [], className = '' }) {
  const { isHindi } = useTranslation();
  const resolvedTitle = title || (isHindi ? 'आप क्या करना चाहेंगे?' : 'What would you like to do?');
  if (!actions.length) return null;
  return (
    <section className={`quick-actions ${className}`} aria-label={resolvedTitle}>
      <h2 className="quick-actions-title">{resolvedTitle}</h2>
      <div className="quick-actions-grid">
        {actions.map(({ label, labelHi, hint, hintHi, to, icon: Icon, tone = 'brand' }) => {
          const textLabel = isHindi && labelHi ? labelHi : label;
          const textHint = isHindi && hintHi ? hintHi : hint;
          return (
            <Link key={to + label} to={to} className={`quick-action quick-action-${tone}`}>
              <span className="quick-action-icon" aria-hidden="true">
                {Icon && <Icon size={22} />}
              </span>
              <span className="quick-action-text">
                <span className="quick-action-label">{textLabel}</span>
                {textHint && <span className="quick-action-hint">{textHint}</span>}
              </span>
              <ChevronRight size={18} className="quick-action-go" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default QuickActions;
