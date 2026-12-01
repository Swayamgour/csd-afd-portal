import { useState } from 'react'
import StaticPageShell from './StaticPageShell.jsx'
import { Modal } from '../../components/common/Modal.jsx'
import { VIDEOS, videoSrc } from '../../data/staticPages.js'

export default function VideosPage() {
  const [active, setActive] = useState(null)
  const src = active ? videoSrc(active) : ''

  return (
    <StaticPageShell title="Videos">
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead><tr><th>Title</th><th className="sp-col-action">View Videos</th></tr></thead>
          <tbody>
            {VIDEOS.map((v) => (
              <tr key={v.id}>
                <td>{v.title}</td>
                <td>
                  <button type="button" className="sp-action" onClick={() => setActive(v)} disabled={!videoSrc(v)} title={videoSrc(v) ? undefined : 'Video not available yet'}>
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {active && (
        <Modal isOpen onClose={() => setActive(null)} title={active.title.replace(/\s*:-?\s*$/, '')} maxWidth="900px">
          {src ? (
            // key forces the player to reload when another video is opened
            <video key={src} className="sp-video" src={src} controls autoPlay playsInline controlsList="nodownload">
              Your browser does not support the video tag.
            </video>
          ) : (
            <p className="sp-video-missing">Video is not available yet.</p>
          )}
        </Modal>
      )}
    </StaticPageShell>
  )
}
