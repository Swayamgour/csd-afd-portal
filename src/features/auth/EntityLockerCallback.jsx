import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import AuthArt from '../../pages/AuthArt.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleNavigatePath } from '../../permissions/roles.js';
import { setCredentials } from '../../redux/slices/authSlice.js';
import { useEntityLockerCompleteLoginMutation, useEntityLockerLinkCompleteMutation } from '../../redux/api/authApi.js';
import { entityLockerMessage, getEntityLockerBind, startEntityLockerLogin } from '../../utils/entityLocker.js';

const jobs = new Map(); // each single-use ticket is processed once, even under StrictMode

export default function EntityLockerCallback() {
  const [params] = useSearchParams();
  const initial = useRef(null);
  if (!initial.current) {
    initial.current = {
      status: params.get('status'),
      mode: String(params.get('mode') || '').toUpperCase(),
      code: params.get('code'),
      ticket: params.get('ticket'),
    };
  }
  const { status, mode, code, ticket } = initial.current;
  const valid = status === 'ok' && Boolean(ticket);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, login, refreshMe, token } = useAuth();
  const [completeLogin] = useEntityLockerCompleteLoginMutation();
  const [completeLink] = useEntityLockerLinkCompleteMutation();
  const [error, setError] = useState(valid ? '' : entityLockerMessage(code));
  const profilePath = String(user?.role).toUpperCase() === 'OEM' ? '/oem/profile' : '/dealer/profile';

  useEffect(() => {
    window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    if (!valid) return;
    if (!jobs.has(ticket)) {
      jobs.set(ticket, (async () => {
        if (mode === 'LOGIN') {
          const res = await completeLogin({ ticket, bind: getEntityLockerBind() }).unwrap();
          const accessToken = res.accessToken || res.token;
          if (!res.user || !accessToken) throw new Error('Sign-in response is missing credentials.');
          dispatch(setCredentials({ user: res.user, token: accessToken }));
          await login({ authenticatedUser: res.user, authenticatedToken: accessToken, refreshToken: res.refreshToken });
          navigate(getRoleNavigatePath(res.user.role), { replace: true });
        } else {
          await completeLink({ ticket }).unwrap();
          await refreshMe(token);
          navigate(profilePath, { replace: true, state: { entityLocker: 'linked' } });
        }
      })());
    }
    jobs.get(ticket).catch((e) => setError(entityLockerMessage(e?.data?.code, e?.data?.message || e?.message)));
  }, [valid, ticket, mode, completeLogin, completeLink, dispatch, login, navigate, refreshMe, token, profilePath]);

  return (
    <div className="wrap auth">
      <AuthArt title="Entity Locker verification" text="We are verifying your organisation securely with Entity Locker." />
      <div className="panel logincard authcard" role="status" aria-live="polite">
        {!error ? (
          <div className="row align-center justify-center gap-1" style={{ padding: '2rem 0' }}>
            <Loader variant="inline" size="md" />
            <span>{mode === 'LINK' ? 'Linking Entity Locker…' : 'Signing you in…'}</span>
          </div>
        ) : (
          <>
            <div className="alert-banner danger mb-3 row align-center gap-1" role="alert">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
            <div className="row gap-1 flex-wrap">
              {mode === 'LINK' ? (
                <Link to={profilePath} className="btn"><ArrowLeft size={16} /> <span>Back to Profile</span></Link>
              ) : (
                <>
                  <button type="button" className="btn out" onClick={startEntityLockerLogin}>Try Entity Locker again</button>
                  <Link to="/login" className="btn"><ArrowLeft size={16} /> <span>Back to sign in</span></Link>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
