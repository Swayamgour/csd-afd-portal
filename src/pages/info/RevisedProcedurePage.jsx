import StaticPageShell from './StaticPageShell.jsx'
import { REVISED_PROCEDURE_PDF } from '../../data/staticPages.js'

export default function RevisedProcedurePage() {
  return (
    <StaticPageShell title="Revised Procedure & Checklist" wide>
      <div className="sp-pdf-actions">
        <a className="btn" href={REVISED_PROCEDURE_PDF} target="_blank" rel="noopener noreferrer">Open in new tab</a>
        <a className="btn" href={REVISED_PROCEDURE_PDF} download>Download PDF</a>
      </div>
      <iframe className="sp-pdf-frame" src={REVISED_PROCEDURE_PDF} title="Revised Procedure and Checklist" />
      <p className="sp-contact-note">
        If the document does not load above, use “Open in new tab”.
      </p>
    </StaticPageShell>
  )
}
