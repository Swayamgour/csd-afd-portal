import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import '../../styles/static-pages.css'

// Common hero (title + breadcrumb) used by all static info pages.
export default function StaticPageShell({ title, children, wide = false }) {
  return (
    <>
      <div className="sp-hero">
        <h1>{title}</h1>
        <nav className="sp-crumbs" aria-label="Breadcrumb">
          <Link to="/"><Home size={14} aria-hidden /> Home</Link>
          <span aria-hidden>›</span>
          <span aria-current="page">{title}</span>
        </nav>
      </div>
      <div className="sp-body" style={wide ? { maxWidth: 1300 } : undefined}>{children}</div>
    </>
  )
}
