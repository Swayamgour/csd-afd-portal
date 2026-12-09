import { Link } from 'react-router-dom';
import StaticPageShell from './StaticPageShell.jsx';
import { CONTACT_ROWS } from '../../data/staticPages.js';
import { useTranslation } from '../../i18n/index.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Lines = ({ items = [], extra }) => (
  <div className="sp-contact-lines">
    {items.map((l, i) => (EMAIL.test(l) ? <div key={i}><a href={`mailto:${l}`}>{l}</a></div> : <div key={i}>{l}</div>))}
    {extra && <div><Link className="sp-action" to={extra.to}>{extra.label}</Link></div>}
  </div>
);

export default function ContactPage() {
  const { t } = useTranslation();

  return (
    <StaticPageShell title={t('public.info.contactTitle')}>
      <h2 style={{ textAlign: 'center', fontWeight: 500, textTransform: 'uppercase' }}>{t('public.info.contactTitle')}</h2>
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead>
            <tr>
              <th className="sp-col-sl">{t('public.info.slNo')}</th>
              <th>{t('public.info.issueType')}</th>
              <th>{t('public.info.contactEmailCol')}</th>
              <th>{t('public.info.copyToCol')}</th>
            </tr>
          </thead>
          <tbody>
            {CONTACT_ROWS.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{r.q}</td>
                <td><Lines items={r.to} extra={r.link} /></td>
                <td><Lines items={r.copy} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ textAlign: 'center', marginTop: '1.5rem' }}>
        <Link className="btn" to="/info/depot-contact-details">{t('public.info.depotContactBtn')}</Link>
      </p>
    </StaticPageShell>
  );
}
