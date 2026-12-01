import { lazy } from 'react'
import { useParams } from 'react-router-dom'

// Static, fully-built info pages. Add a new page here: topic slug -> component.
const STATIC_PAGES = {
  terms: lazy(() => import('./info/TermsPage.jsx')),
  contact: lazy(() => import('./info/ContactPage.jsx')),
  videos: lazy(() => import('./info/VideosPage.jsx')),
  'user-manual': lazy(() => import('./info/UserManualPage.jsx')),
  'revised-procedure': lazy(() => import('./info/RevisedProcedurePage.jsx')),
}

export default function Info() {
  const { topic } = useParams()
  const Page = STATIC_PAGES[topic]
  if (Page) return <Page />

  // Topics that are not built yet keep the old placeholder.
  const t = topic.replace(/-/g, ' ')
  return (<div className="wrap"><h1 className="portal-text-capitalize">{t}</h1><div className="panel"><p>[Official Information To Be Provided]</p></div></div>)
}
