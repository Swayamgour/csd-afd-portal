import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { startDigiLocker } from '../../utils/digilocker.js';
import { useTranslation } from '../../i18n/index.js';

/**
 * "Sign in / Register with DigiLocker" button. Beneficiaries only.
 * mode: 'LOGIN' | 'REGISTER'
 */
export default function DigiLockerButton({ mode = 'LOGIN', disabled = false, label }) {
  const { isHindi } = useTranslation();
  const defaultLabel = mode === 'REGISTER'
    ? (isHindi ? 'डिजिलॉकर से पंजीकरण करें' : 'Register with DigiLocker')
    : (isHindi ? 'लाभार्थी: डिजिलॉकर से लॉगिन करें' : 'Beneficiary: Sign in with DigiLocker');
  const text = label || defaultLabel;
  return (
    <button
      type="button"
      className="btn big wide out row align-center justify-center gap-1 digilocker-btn"
      style={{ display: 'flex' }}
      disabled={disabled}
      onClick={() => startDigiLocker(mode)}
    >
      <ShieldCheck size={18} aria-hidden />
      <span>{text}</span>
    </button>
  );
}
