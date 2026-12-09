import { useState } from 'react';
import StaticPageShell from './StaticPageShell.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { VIDEOS, videoSrc } from '../../data/staticPages.js';
import { useTranslation } from '../../i18n/index.js';

export default function VideosPage() {
  const [active, setActive] = useState(null);
  const { t } = useTranslation();
  const src = active ? videoSrc(active) : '';

  return (
    <StaticPageShell title={t('public.info.videosTitle')}>
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead><tr><th>{t('public.info.videoTableTitle')}</th><th className="sp-col-action">{t('public.info.viewVideosCol')}</th></tr></thead>
          <tbody>
            {VIDEOS.map((v) => (
              <tr key={v.id}>
                <td>{v.title}</td>
                <td>
                  <button type="button" className="sp-action" onClick={() => setActive(v)} disabled={!videoSrc(v)} title={videoSrc(v) ? undefined : t('public.info.videoUnavailable')}>
                    {t('common.actions.view')}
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
            <video key={src} className="sp-video" src={src} controls autoPlay playsInline controlsList="nodownload">
              Your browser does not support the video tag.
            </video>
          ) : (
            <p className="sp-video-missing">{t('public.info.videoUnavailable')}</p>
          )}
        </Modal>
      )}
    </StaticPageShell>
  );
}
