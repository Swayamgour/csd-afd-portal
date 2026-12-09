import StaticPageShell from './StaticPageShell.jsx';
import { REVISED_PROCEDURE_PDF } from '../../data/staticPages.js';
import { useTranslation } from '../../i18n/index.js';

export default function RevisedProcedurePage() {
  const { t } = useTranslation();

  return (
    <StaticPageShell title={t('public.info.revisedTitle')} wide>
      <div className="sp-pdf-actions">
        <a className="btn" href={REVISED_PROCEDURE_PDF} target="_blank" rel="noopener noreferrer">{t('public.info.openInNewTab')}</a>
        <a className="btn" href={REVISED_PROCEDURE_PDF} download>{t('public.info.downloadPdf')}</a>
      </div>
      <iframe className="sp-pdf-frame" src={REVISED_PROCEDURE_PDF} title={t('public.info.revisedTitle')} />
      <p className="sp-contact-note">
        {t('public.info.pdfFallbackNote')}
      </p>
    </StaticPageShell>
  );
}
