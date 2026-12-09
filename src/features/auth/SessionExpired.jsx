import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, LogIn } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export default function SessionExpired() {
  const { t } = useTranslation();

  return (
    <div className="state-screen-container wrap py-4 text-center">
      <div className="panel max-w-lg mx-auto p-4 shadow-lg">
        <div className="shield-icon-circle mx-auto mb-2 text-warning">
          <Clock size={48} />
        </div>
        <h1 className="h2 mb-1">{t('auth.session.expiredTitle')}</h1>
        <p className="muted small mb-3">
          {t('auth.session.expiredText')}
        </p>

        <div className="row justify-center gap-1">
          <Link to="/login" className="btn">
            <LogIn size={16} />
            <span>{t('auth.session.loginAgain')}</span>
          </Link>
          <Link to="/" className="btn out">
            <span>{t('auth.session.goHome')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
