import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

/**
 * Bilingual EN | हिंदी toggle placed beside FontSizeResizer in both public & portal headers.
 */
export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useTranslation();

  return (
    <div
      className={`lang-switcher-control ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      <Languages size={13} className="lang-switcher-icon" aria-hidden="true" />
      <button
        type="button"
        className={`lang-switcher-btn ${lang === 'en' ? 'active' : ''}`}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        title={t('common.actions.switchToEnglish')}
      >
        EN
      </button>
      <span className="lang-switcher-sep" aria-hidden="true">|</span>
      <button
        type="button"
        className={`lang-switcher-btn ${lang === 'hi' ? 'active' : ''}`}
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        title={t('common.actions.switchToHindi')}
      >
        हिंदी
      </button>
    </div>
  );
}
