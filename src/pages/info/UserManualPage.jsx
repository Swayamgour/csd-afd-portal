import StaticPageShell from './StaticPageShell.jsx';
import { USER_MANUALS } from '../../data/staticPages.js';
import { useTranslation } from '../../i18n/index.js';

export default function UserManualPage() {
  const { t } = useTranslation();

  return (
    <StaticPageShell title={t('public.info.manualsTitle')}>
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead><tr><th>{t('public.info.manualTableTitle')}</th><th className="sp-col-action">{t('public.info.clickDownloadCol')}</th></tr></thead>
          <tbody>
            {USER_MANUALS.map((m) => (
              <tr key={m.id}>
                <td>{m.title}</td>
                <td>
                  {m.url
                    ? <a className="sp-action" href={m.url} target="_blank" rel="noopener noreferrer" download>{t('common.actions.download')}</a>
                    : <span className="sp-action" aria-disabled="true" style={{ color: '#a3adc4' }}>{t('common.actions.download')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </StaticPageShell>
  );
}
