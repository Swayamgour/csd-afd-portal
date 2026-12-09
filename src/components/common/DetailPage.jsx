import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Loader from './Loader.jsx';
import { ErrorState } from './States.jsx';
import { useTranslation } from '../../i18n/index.js';

export function DetailPage({
  eyebrow,
  title,
  subtitle,
  backTo,
  backLabel,
  status,
  actions,
  summary,
  loading = false,
  error = false,
  errorMessage,
  onRetry,
  children,
}) {
  const { t, isHindi } = useTranslation();
  const navigate = useNavigate();
  const resolvedBackLabel = backLabel || t('common.back');
  const resolvedErrorMsg = errorMessage || (isHindi ? 'यह अभिलेख लोड नहीं किया जा सका। हो सकता है इसे हटा दिया गया हो या आपके पास अनुमति न हो।' : 'This record could not be loaded. It may have been removed or you may not have access.');

  const goBack = () => {
    if (backTo) navigate(backTo);
    else navigate(-1);
  };

  return (
    <div className="dp">
      <button type="button" className="dp-back" onClick={goBack}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>{resolvedBackLabel}</span>
      </button>

      {loading ? (
        <Loader label={isHindi ? 'विवरण लोड हो रहा है...' : 'Loading details...'} />
      ) : error ? (
        <ErrorState title={isHindi ? 'अभिलेख लोड करने में असमर्थ' : 'Unable to load record'} message={resolvedErrorMsg} onRetry={onRetry} />
      ) : (
        <>
          <header className="dp-hero">
            <div className="dp-hero-main">
              {eyebrow && <span className="dp-eyebrow">{eyebrow}</span>}
              <h1 className="dp-title">{title}</h1>
              {subtitle && <p className="dp-subtitle">{subtitle}</p>}
            </div>
            {(status || actions) && (
              <div className="dp-hero-side">
                {status && <div className="dp-status">{status}</div>}
                {actions && <div className="dp-actions">{actions}</div>}
              </div>
            )}
          </header>

          {Array.isArray(summary) && summary.length > 0 && (
            <div className="dp-summary">
              {summary.map((s, i) => (
                <div key={s.label + i} className={`dp-summary-item ${s.tone ? `tone-${s.tone}` : ''}`}>
                  <span className="dp-summary-label">{s.label}</span>
                  <span className="dp-summary-value">{s.value ?? '—'}</span>
                  {s.hint && <span className="dp-summary-hint">{s.hint}</span>}
                </div>
              ))}
            </div>
          )}

          {children}
        </>
      )}
    </div>
  );
}

/** Two-column responsive layout: wide main column + narrow side column. */
export function DetailColumns({ main, side }) {
  return (
    <div className={`dp-cols ${side ? 'has-side' : ''}`}>
      <div className="dp-col-main">{main}</div>
      {side && <div className="dp-col-side">{side}</div>}
    </div>
  );
}

/** A titled card section. */
export function DetailSection({ title, subtitle, icon: Icon, actions, children, className = '' }) {
  return (
    <section className={`dp-section ${className}`}>
      {(title || actions) && (
        <div className="dp-section-head">
          <div className="dp-section-title-wrap">
            {Icon && (
              <span className="dp-section-icon" aria-hidden="true">
                <Icon size={16} />
              </span>
            )}
            <div>
              <h2 className="dp-section-title">{title}</h2>
              {subtitle && <p className="dp-section-sub">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="dp-section-actions">{actions}</div>}
        </div>
      )}
      <div className="dp-section-body">{children}</div>
    </section>
  );
}

/**
 * Label / value grid.
 * items: [{ label, value, mono?, wide?, strong? }]
 */
export function DetailFields({ items = [], columns = 2 }) {
  return (
    <dl className={`dp-fields cols-${columns}`}>
      {items
        .filter((it) => it && !it.hidden)
        .map((it, i) => (
          <div key={it.label + i} className={`dp-field ${it.wide ? 'is-wide' : ''}`}>
            <dt>{it.label}</dt>
            <dd className={`${it.mono ? 'is-mono' : ''} ${it.strong ? 'is-strong' : ''}`}>
              {it.value === undefined || it.value === null || it.value === '' ? '—' : it.value}
            </dd>
          </div>
        ))}
    </dl>
  );
}

/** Simple note / alert strip. tone: info | warn | ok | bad */
export function DetailNote({ tone = 'info', children }) {
  return <div className={`dp-note tone-${tone}`}>{children}</div>;
}

export default DetailPage;
