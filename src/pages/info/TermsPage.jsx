import { Link } from 'react-router-dom';
import StaticPageShell from './StaticPageShell.jsx';
import { TERMS_HI, TERMS_EN } from '../../data/staticPages.js';
import { useTranslation } from '../../i18n/index.js';

function TermsList({ data }) {
  return (
    <>
      <h2>{data.title}</h2>
      <ol>
        {data.items.map((it, i) => (
          <li key={i}>
            {it.t}{' '}
            {it.link && <Link to={it.link.to}>{it.link.label}</Link>}
            {it.after}
            {it.sub && it.sub.map((s, j) => <span className="sp-sub" key={j}>{s}</span>)}
          </li>
        ))}
      </ol>
    </>
  );
}

export default function TermsPage() {
  const { t, isHindi } = useTranslation();

  return (
    <StaticPageShell title={t('public.info.termsTitle')}>
      <div className="sp-terms">
        {isHindi ? (
          <div lang="hi"><TermsList data={TERMS_HI} /></div>
        ) : (
          <div lang="en"><TermsList data={TERMS_EN} /></div>
        )}
      </div>
    </StaticPageShell>
  );
}
