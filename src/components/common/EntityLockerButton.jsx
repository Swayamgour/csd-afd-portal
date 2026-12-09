import React from 'react';
import { Building2 } from 'lucide-react';
import { startEntityLockerLogin } from '../../utils/entityLocker.js';
import { useTranslation } from '../../i18n/index.js';

/** "Sign in with Entity Locker" button. OEM and Dealer accounts only. */
export default function EntityLockerButton({ disabled = false }) {
  const { isHindi } = useTranslation();
  return (
    <button
      type="button"
      className="btn big wide out row align-center justify-center gap-1"
      style={{ display: 'flex' }}
      disabled={disabled}
      onClick={startEntityLockerLogin}
    >
      <Building2 size={18} aria-hidden />
      <span>{isHindi ? 'OEM / डीलर: एंटिटी लॉकर से लॉगिन करें' : 'OEM / Dealer: Sign in with Entity Locker'}</span>
    </button>
  );
}
