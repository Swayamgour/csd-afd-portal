import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from '../i18n/index.js';

const a = [
  ['user-manual', 'common.footer.userManual'],
  ['verify-supply-order', 'common.footer.verifySupplyOrder'],
  ['terms', 'common.footer.terms'],
  ['contact', 'common.footer.contactUs'],
  ['videos', 'common.footer.videos'],
];
const b = [
  ['faq', 'common.footer.faq'],
  ['help-desk', 'common.footer.helpDesk'],
  ['eligibility', 'common.footer.eligibilityCriteria'],
  ['payments', 'common.footer.howToPay'],
  ['revised-procedure', 'common.footer.revisedProcedure'],
];

const FooterColumn = ({ title, items, t }) => (
  <div>
    <h2>{title}</h2>
    <ul>{items.map(([s, key]) => <li key={s}><Link to={`/info/${s}`}>{t(key)}</Link></li>)}</ul>
  </div>
);

export default function Footer() {
  const { t } = useTranslation();
  const data = new Date();

  return (
    <footer className="ftr">
      <div className="ftr-grid">
        <div className="ftr-about">
          <img src="https://afd.csdindia.gov.in/wp-content/uploads/media/2021/08/logo-1.png" width="150" alt="CSD AFD Logo" className="ftr-logo" />
          <p>{t('common.footer.tagline')}</p>
          <p className="muted-l">{t('common.footer.nicNote')}</p>
        </div>
        <nav aria-label="Footer" className="ftr-links">
          <FooterColumn title={t('common.footer.quickLinks')} items={a} t={t} />
          <FooterColumn title={t('common.footer.support')} items={b} t={t} />
        </nav>
        <section aria-labelledby="vig" className="ftr-vig">
          <h2 id="vig"><ShieldCheck size={18} aria-hidden /> {t('common.footer.beVigilant')}</h2>
          <p>{t('common.footer.vigilantText')}</p>
        </section>
      </div>

      <div>
        <p className="ftr-visitors">{t('common.footer.visitors')}</p>
      </div>
      <p className="copy">
        {t('common.footer.copyright', { year: data.getFullYear() })}{' '}
        <Link to="/info/privacy">{t('common.footer.privacyPolicy')}</Link> | <Link to="/info/disclaimer">{t('common.footer.disclaimer')}</Link>.
      </p>
    </footer>
  );
}
