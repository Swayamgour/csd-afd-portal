import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Card from './Card.jsx';
import Button from './Button.jsx';
import Input from './Input.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useEntityLockerLinkStartMutation, useEntityLockerUnlinkMutation } from '../../redux/api/authApi.js';
import { entityLockerMessage } from '../../utils/entityLocker.js';

/** Link / unlink Entity Locker on the OEM and Dealer profile pages. */
export default function EntityLockerCard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const linked = Boolean(user?.entityLocker?.isLinked);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [linkStart, { isLoading: linking }] = useEntityLockerLinkStartMutation();
  const [unlink, { isLoading: unlinking }] = useEntityLockerUnlinkMutation();

  if (!['OEM', 'DEALER'].includes(String(user?.role).toUpperCase())) return null;

  const submit = async () => {
    setError('');
    if (!password) { setError('Enter your current password to continue.'); return; }
    try {
      if (linked) {
        await unlink({ currentPassword: password }).unwrap();
        await logout(); // the backend revokes the session on unlink
      } else {
        const { url } = await linkStart({ currentPassword: password }).unwrap();
        window.location.assign(url);
      }
    } catch (e) {
      setError(entityLockerMessage(e?.data?.code, e?.data?.message || e?.message));
    }
  };

  return (
    <Card title="Entity Locker">
      <p className="small muted mb-2">
        {linked
          ? `Linked${user.entityLocker.entityName ? ` to ${user.entityLocker.entityName}` : ''}. Unlinking will sign you out.`
          : 'Link your organisation’s Entity Locker account to sign in with it.'}
      </p>
      {location.state?.entityLocker === 'linked' && linked && (
        <div className="alert-banner success mb-2 small" role="status">Entity Locker linked successfully.</div>
      )}
      {error && <div className="alert-banner error mb-2 small" role="alert">{error}</div>}
      <div className="form-field mb-2" style={{ maxWidth: 360 }}>
        <Input id="elPwd" type="password" autoComplete="current-password" placeholder="Current password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button variant={linked ? 'outline' : 'primary'} onClick={submit} loading={linking || unlinking}>
        {linked ? 'Unlink Entity Locker' : 'Link Entity Locker'}
      </Button>
    </Card>
  );
}
