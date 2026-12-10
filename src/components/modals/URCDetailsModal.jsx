import React from 'react';
import { X, Store } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export function URCDetailsModal({ isOpen, onClose, urc }) {
  const { t, isHindi } = useTranslation();
  if (!isOpen || !urc) return null;

  return (
    <div className="modal-backdrop admin-portal" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header matching Fig. 8 */}
        <div className="modal-header">
          <div className="row align-center gap-1">
            <Store size={20} color="#0f766e" />
            <h3 className="modal-title">{isHindi ? 'यूआरसी (URC) विवरण' : 'URC Details'}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="modal-close-btn"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content matching Fig. 8 */}
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">{isHindi ? 'यूआरसी कोड:' : 'URC Code:'}</label>
            <input
              type="text"
              readOnly
              value={urc.code || '685'}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isHindi ? 'यूआरसी का नाम:' : 'Name of URC:'}</label>
            <input
              type="text"
              readOnly
              value={urc.name || '7 WING AF'}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isHindi ? 'यूआरसी का पता:' : "URC's Address:"}</label>
            <textarea
              readOnly
              rows={3}
              value={urc.address || 'C/O 56 APO'}
              className="form-control textarea-no-resize"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isHindi ? 'संपर्क व्यक्ति का नाम:' : 'Contact Person Name:'}</label>
            <input
              type="text"
              readOnly
              value={urc.contactPerson || '-'}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isHindi ? 'मोबाइल संख्या:' : 'Mobile Number:'}</label>
            <input
              type="text"
              readOnly
              value={urc.phone || '-'}
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">{isHindi ? 'ईमेल:' : 'Email:'}</label>
            <input
              type="text"
              readOnly
              value={urc.email || 'urc-685@gmail.com'}
              className="form-control"
            />
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary btn-sm"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default URCDetailsModal;
