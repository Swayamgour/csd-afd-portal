import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_HOMES } from '../permissions/roles.js';
import { useTranslation } from '../i18n/index.js';

export default function Breadcrumbs({ customItems }) {
  const location = useLocation();
  const { role } = useAuth();
  const { t } = useTranslation();
  const homePath = ROLE_HOMES[role] || '/beneficiary/dashboard';

  if (customItems && customItems.length > 0) {
    return (
      <nav className="enterprise-bc" aria-label="Breadcrumb">
        <ol className="row align-center gap-1">
          <li>
            <Link to={homePath} className="bc-home row align-center gap-1 small">
              <Home size={13} aria-hidden="true" />
              <span>{t('common.nav.dashboard')}</span>
            </Link>
          </li>
          {customItems.map(([label, to], idx) => {
            const isLast = idx === customItems.length - 1;
            return (
              <React.Fragment key={idx}>
                <li aria-hidden="true" className="bc-separator">
                  <ChevronRight size={13} />
                </li>
                <li>
                  {isLast || !to ? (
                    <span className="bc-current small font-semibold" aria-current="page">
                      {label}
                    </span>
                  ) : (
                    <Link to={to} className="bc-link small">
                      {label}
                    </Link>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ol>
      </nav>
    );
  }

  // Derive from location.pathname
  const segments = location.pathname.split('/').filter(Boolean);
  if (segments.length <= 1) return null;

  // On a role's landing page the trail would read "Dashboard > Dashboard".
  // Hide it so the header does not waste a full row of vertical space.
  if (segments[segments.length - 1] === 'dashboard') return null;

  return (
    <nav className="enterprise-bc" aria-label="Breadcrumb">
      <ol className="row align-center gap-1">
        <li>
          <Link to={homePath} className="bc-home row align-center gap-1 small">
            <Home size={13} aria-hidden="true" />
            <span>{t('common.nav.dashboard')}</span>
          </Link>
        </li>
        {segments.slice(1).map((seg, idx) => {
          const isLast = idx === segments.length - 2;
          const looksLikeId = /^[a-f0-9]{24}$/i.test(seg) || /^[0-9a-f-]{32,36}$/i.test(seg) || /^\d{5,}$/.test(seg);
          const formatted = looksLikeId ? t('common.header.details') : seg.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          return (
            <React.Fragment key={idx}>
              <li aria-hidden="true" className="bc-separator">
                <ChevronRight size={13} />
              </li>
              <li>
                {isLast ? (
                  <span className="bc-current small font-semibold" aria-current="page">
                    {formatted}
                  </span>
                ) : (
                  <span className="bc-segment small muted">{formatted}</span>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
