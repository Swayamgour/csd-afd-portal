import StaticPageShell from './StaticPageShell.jsx'
import { USER_MANUALS } from '../../data/staticPages.js'

export default function UserManualPage() {
  return (
    <StaticPageShell title="User Manual">
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead><tr><th>Title</th><th className="sp-col-action">Click &amp; Download</th></tr></thead>
          <tbody>
            {USER_MANUALS.map((m) => (
              <tr key={m.id}>
                <td>{m.title}</td>
                <td>
                  {m.url
                    ? <a className="sp-action" href={m.url} target="_blank" rel="noopener noreferrer" download>Download</a>
                    : <span className="sp-action" aria-disabled="true" style={{ color: '#a3adc4' }}>Download</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </StaticPageShell>
  )
}
