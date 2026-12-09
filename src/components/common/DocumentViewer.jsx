import React from 'react';
import { FileText, Download, ShieldCheck } from 'lucide-react';
import Button from './Button.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DocumentViewer({
  name,
  size,
  status,
  url = '#',
  onDownload
}) {
  const { isHindi } = useTranslation();
  const resolvedStatus = status ?? (isHindi ? 'सत्यापित' : 'Verified');
  return (
    <div className="panel doc-viewer-item between">
      <div className="doc-meta-left row align-center gap-1">
        <div className="doc-icon-wrap">
          <FileText size={22} className="text-brand" />
        </div>
        <div>
          <h4 className="doc-name font-medium small mb-0">{name}</h4>
          <div className="doc-sub small muted row align-center gap-1">
            <span>{size}</span>
            <span>·</span>
            <span className="doc-status text-green font-medium">
              <ShieldCheck size={12} className="inline mr-1" />
              {resolvedStatus}
            </span>
          </div>
        </div>
      </div>

      <div className="doc-actions-right row gap-1">
        <Button
          size="sm"
          variant="outline"
          icon={Download}
          onClick={() => {
            if (onDownload) onDownload();
            else alert(isHindi ? `प्रामाणिक सरकारी प्रमाणित दस्तावेज़ डाउनलोड हो रहा है: ${name}` : `Downloading authentic government certified document: ${name}`);
          }}
        >
          {isHindi ? 'डाउनलोड' : 'Download'}
        </Button>
      </div>
    </div>
  );
}
