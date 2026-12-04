import React from 'react';
import { Building2 } from 'lucide-react';
import { startEntityLockerLogin } from '../../utils/entityLocker.js';

/** "Sign in with Entity Locker" button. OEM and Dealer accounts only. */
export default function EntityLockerButton({ disabled = false }) {
  return (
    <button
      type="button"
      className="btn big wide out row align-center justify-center gap-1"
      style={{ display: 'flex' }}
      disabled={disabled}
      onClick={startEntityLockerLogin}
    >
      <Building2 size={18} aria-hidden />
      <span>OEM / Dealer: Sign in with Entity Locker</span>
    </button>
  );
}
