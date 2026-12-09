import React from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger', // 'danger' | 'primary'
  loading = false
}) {
  const { t, isHindi } = useTranslation();
  const resolvedTitle = title || (isHindi ? 'कार्रवाई की पुष्टि करें' : 'Confirm Action');
  const resolvedMessage = message || (isHindi ? 'क्या आप वाकई इस कार्रवाई के साथ आगे बढ़ना चाहते हैं? इसे पूर्ववत नहीं किया जा सकता।' : 'Are you sure you want to proceed with this action? This operation cannot be undone.');
  const resolvedConfirm = confirmLabel || t('common.confirm');
  const resolvedCancel = cancelLabel || t('common.cancel');
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={resolvedTitle}
      maxWidth="460px"
      footer={
        <div className="modal-footer-btns">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {resolvedCancel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {resolvedConfirm}
          </Button>
        </div>
      }
    >
      <div className="confirm-body row align-center gap-1">
        <div className="confirm-icon text-danger">
          <AlertCircle size={32} aria-hidden="true" />
        </div>
        <p className="confirm-text small">{resolvedMessage}</p>
      </div>
    </Modal>
  );
}
