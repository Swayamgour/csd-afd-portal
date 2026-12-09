import React from 'react';
import { Menu, ShieldCheck } from 'lucide-react';
import NotificationCenter from './NotificationCenter.jsx';
import UserMenu from './UserMenu.jsx';
import FontSizeResizer from '../components/common/FontSizeResizer.jsx';
import LanguageSwitcher from '../components/common/LanguageSwitcher.jsx';
import { useTranslation } from '../i18n/index.js';

export default function HeaderBar({ onToggleSidebar }) {
  const { t } = useTranslation();

  return (
    <header className="app-header-bar">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn icon-btn show-mobile circle"
          onClick={onToggleSidebar}
          aria-label={t('common.header.toggleMenu')}
        >
          <Menu size={20} />
        </button>

        <div className="header-branding-badge">
          <ShieldCheck size={18} className="text-saffron flex-shrink-0" />
          <span className="small font-semibold">
            {t('common.brand.govTitle')}
          </span>
        </div>
      </div>

      <div className="header-right">
        {/* Font size accessibility controller | A- A A+ | */}
        <FontSizeResizer />

        {/* Language switcher EN | हिंदी */}
        <LanguageSwitcher />

        {/* Notifications */}
        <NotificationCenter />

        {/* User Account Menu */}
        <UserMenu />
      </div>
    </header>
  );
}
