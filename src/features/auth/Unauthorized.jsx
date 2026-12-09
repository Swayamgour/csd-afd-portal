import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_HOMES } from '../../permissions/roles.js';
import { useTranslation } from '../../i18n/index.js';

export default function Unauthorized() {
  const { role } = useAuth();
  const { t } = useTranslation();
  const homePath = ROLE_HOMES[role] || '/';

  return (
    <div className="state-screen-container wrap py-4 text-center">
      <div className="panel max-w-lg mx-auto p-4 shadow-lg">
        <div className="shield-icon-circle mx-auto mb-2 text-danger">
          <ShieldAlert size={48} />
        </div>
        <h1 className="h2 mb-1">{t('auth.session.unauthorizedTitle')}</h1>
        <p className="muted small mb-3">
          {t('auth.session.unauthorizedText', { role: role || 'Guest' })}
        </p>

        <div className="row justify-center gap-1">
          <Link to={homePath} className="btn">
            <Home size={16} />
            <span>{t('auth.session.returnAuthorizedHome')}</span>
          </Link>
          <Link to="/login" className="btn out">
            <ArrowLeft size={16} />
            <span>{t('auth.session.switchRoleLogin')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
