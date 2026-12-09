import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useVerifyCredentialsMutation } from '../../redux/api/authApi.js';
import {
  User, Lock, Eye, EyeOff, AlertCircle, RefreshCw, KeyRound, ArrowLeft, ChevronDown, Settings, Landmark, Building2, Warehouse, Store, Factory, Car, Medal, Hourglass
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleNavigatePath, isPathAllowedForRole } from '../../permissions/roles.js';
import { makeCaptcha } from '../../utils/captcha.js';
import DigiLockerButton from '../../components/common/DigiLockerButton.jsx';
import EntityLockerButton from '../../components/common/EntityLockerButton.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

// Test / demo accounts are visible in development mode only.
const SHOW_DEMO_ACCOUNTS = Boolean(import.meta.env.DEV);

// const TEST_ACCOUNTS = [
//   { role: 'ADMIN', label: 'System Admin', tag: 'Admin', icon: Settings, username: 'admincsd', password: 'Test@123456' },
//   { role: 'CS_DIRECTOR', label: 'CS Director', tag: 'Director', icon: Landmark, username: 'cs_director_test', password: 'Test@123456' },
//   { role: 'CSD_HO', label: 'CSD HO', tag: 'Head Office', icon: Building2, username: 'csd_ho_test', password: 'Test@123456' },
//   { role: 'DEPOT_OFFICIAL', label: 'Depot Official', tag: 'Depot', icon: Warehouse, username: 'depot_delhi_test', password: 'Test@123456' },
//   { role: 'URC', label: 'URC Officer', tag: 'URC', icon: Store, username: 'urc_delhi_test', password: 'Test@123456' },
//   { role: 'OEM', label: 'OEM (Mahindra)', tag: 'OEM', icon: Factory, username: 'oem_mahindra_test', password: 'Passw0rd!x' },
//   { role: 'DEALER', label: 'Dealer (Supreme Mobiles)', tag: 'Dealer', icon: Car, username: 'dealer_hisar', password: 'Dealer@123456' },
//   { role: 'DEALER', label: 'Dealer (Koncept Mahindra)', tag: 'Dealer 2', icon: Car, username: 'dealer_koncept', password: 'Dealer@123456' },
//   { role: 'BENEFICIARY', label: 'Beneficiary (Rajesh Kumar)', tag: 'Beneficiary', icon: Medal, username: 'rajesh_kumar', password: 'Beneficiary@123456' },
//   { role: 'BENEFICIARY', label: 'Beneficiary (Pending)', tag: 'Pending', icon: Hourglass, username: 'pending_beneficiary', password: 'Pending@123456' },
// ];


const TEST_ACCOUNTS = [
  { role: 'ADMIN', label: 'System Admin', tag: 'Admin', icon: Settings, username: 'admincsd', password: 'Test@123456' },
  { role: 'CS_DIRECTOR', label: 'CS Director', tag: 'Director', icon: Landmark, username: 'cs_director_test', password: 'Test@123456' },
  { role: 'CSD_HO', label: 'CSD HO', tag: 'Head Office', icon: Building2, username: 'csd_ho_test', password: 'Test@123456' },
  // { role: 'DEPOT_OFFICIAL', label: 'Depot Official (Delhi)', tag: 'Depot', icon: Warehouse, username: 'depot_delhi_test', password: 'Test@123456' },
  { role: 'DEPOT_OFFICIAL', label: 'Depot Official (Kapur)', tag: 'Depot 2', icon: Warehouse, username: 'depot_kapur', password: 'Test@123456' },
  // { role: 'URC', label: 'URC Officer (Delhi)', tag: 'URC', icon: Store, username: 'urc_delhi_test', password: 'Test@123456' },
  { role: 'URC', label: 'URC Officer (Kanpur)', tag: 'URC 2', icon: Store, username: 'urc_kanpur', password: 'Test@123456' },
  // { role: 'OEM', label: 'OEM (Mahindra)', tag: 'OEM', icon: Factory, username: 'oem_mahindra_test', password: 'Passw0rd!x' },
  { role: 'OEM', label: 'OEM (Tata)', tag: 'OEM 2', icon: Factory, username: 'oem_tata_test', password: 'Passw0rd!x' },
  // { role: 'DEALER', label: 'Dealer (Supreme Mobiles)', tag: 'Dealer', icon: Car, username: 'dealer_hisar', password: 'Dealer@123456' },
  // { role: 'DEALER', label: 'Dealer (Koncept Mahindra)', tag: 'Dealer 2', icon: Car, username: 'dealer_koncept', password: 'Dealer@123456' },
  { role: 'BENEFICIARY', label: 'Beneficiary (Rajesh Kumar)', tag: 'Beneficiary', icon: Medal, username: 'demo006', password: 'Admin@123' },
  { role: 'BENEFICIARY', label: 'Beneficiary (Pending)', tag: 'Pending', icon: Hourglass, username: 'demo005', password: 'Admin@123' },
  { role: 'DEALER', label: 'Dealer (Supreme Mobiles)', tag: 'Dealer', icon: Car, username: 'dlr-knp-001', password: 'Pa$$w0rd!' },
];

// Same Field markup as the Register page
function Field({ id, label, req, err, children }) {
  return (
    <div className="fgrp">
      <label htmlFor={id}>
        {label}
        {req && (
          <span className="req-star" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      <p className="err" role={err ? 'alert' : undefined}>
        {err && `⚠ ${err}`}
      </p>
    </div>
  );
}

export default function LoginForm({ onNeedOtp }) {
  const [searchParams] = useSearchParams();
  const reason = searchParams.get('reason');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cap, setCap] = useState(makeCaptcha);
  const [capIn, setCapIn] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [activeAccount, setActiveAccount] = useState(null);

  const { login } = useAuth();
  const { t } = useTranslation();
  const [verifyCredentials] = useVerifyCredentialsMutation();
  const navigate = useNavigate();

  const refreshCaptcha = () => {
    setCap(makeCaptcha());
    setCapIn('');
  };

  const pickAccount = (account) => {
    setUsername(account.username);
    setPassword(account.password);
    setActiveAccount(account.username);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    const cleanUsername = username.trim();
    if (!cleanUsername) newErrors.username = 'Enter your User ID ';
    if (!password) newErrors.password = 'Enter your password.';
    if (!capIn.trim()) {
      newErrors.cap = 'Type the captcha text shown above.';
    } else if (capIn.trim() !== cap) {
      newErrors.cap = 'Captcha does not match. Try the new one.';
      refreshCaptcha();
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      // 1. Verify credentials and trigger backend OTP generation
      let credResult;
      try {
        credResult = await verifyCredentials({ username: cleanUsername, password }).unwrap();
      } catch (err) {
        throw new Error(err?.data?.message || 'Invalid username or password. Please verify your credentials.');
      }

      const registeredEmail = credResult.maskedEmail || credResult.data?.maskedEmail || 'registered email';
      const userRole = credResult.role || credResult.data?.role || credResult.data?.user?.role || 'beneficiary';
      // Depot / URC / Dealer / OEM accounts sign in with username + password only (no OTP step)
      const requireOtp = (credResult.data?.requireOtp ?? credResult.requireOtp) !== false;

      // 2. Move to the OTP step, or sign in directly
      if (onNeedOtp && requireOtp) {
        onNeedOtp({
          username: cleanUsername,
          password,
          maskedEmail: registeredEmail,
          role: userRole,
          devOtp: credResult.data?.devOtp || credResult.devOtp || '',
        });
      } else {
        const loggedInUser = await login({ username: cleanUsername, password });
        const finalRole = loggedInUser?.role || userRole;
        const defaultDest = getRoleNavigatePath(finalRole);
        const params = new URLSearchParams(window.location.search);
        const redirectUrl = params.get('redirect');
        const dest =
          redirectUrl && !redirectUrl.startsWith('//') && isPathAllowedForRole(finalRole, redirectUrl)
            ? redirectUrl
            : defaultDest;
        navigate(dest, { replace: true });
      }
    } catch (err) {
      setErrors({ form: err.message || 'Invalid username or password. Please verify your credentials.' });
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled = loading || !username.trim() || !password || !capIn.trim();
  const active = TEST_ACCOUNTS.find((a) => a.username === activeAccount);
  const ActiveIcon = active?.icon;

  return (
    <form
      className="panel logincard authcard"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="lh"
    >
      <div className="between">
        <Link to="/register" className="vli">
          {t('auth.login.newUserReg')}
        </Link>
        <button
          type="button"
          className="circle"
          aria-label={t('common.actions.back')}
          onClick={() => navigate(-1)}
        >
          <ArrowLeft />
        </button>
      </div>

      <h1 id="lh">{t('auth.login.title')}</h1>
      <p className="reg-note">
        {t('auth.login.subtitle')}
      </p>

      {reason === 'session-expired' && (
        <div className="alert-banner warning small mb-3 row align-center gap-1" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span>{t('auth.login.sessionExpiredMsg')}</span>
        </div>
      )}
      {reason === 'auth-required' && (
        <div className="alert-banner warning small mb-3 row align-center gap-1" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span><strong>{t('auth.login.authRequiredTitle')}</strong> {t('auth.login.authRequiredMsg')}</span>
        </div>
      )}
      {reason === 'role-unauthorized' && (
        <div className="alert-banner danger small mb-3 row align-center gap-1" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span><strong>{t('auth.login.roleUnauthTitle')}</strong> {t('auth.login.roleUnauthMsg')}</span>
        </div>
      )}
      {errors.form && (
        <div className="alert-banner danger small mb-3 row align-center gap-1" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      {active && (
        <div className="av2-role-chip">
          <span className="av2-role-chip-icon" aria-hidden="true">
            <ActiveIcon size={16} />
          </span>
          <span>
            {t('auth.login.signingInAs')} <strong>{active.label}</strong>
          </span>
        </div>
      )}

      <Field id="username" label={t('auth.login.userIdLabel')} req err={errors.username}>
        <div className="fld">
          <User size={18} aria-hidden />
          <input
            id="username"
            autoComplete="username"
            placeholder={t('auth.login.userIdPlaceholder')}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setActiveAccount(null);
              if (errors.username || errors.form) setErrors({});
            }}
            disabled={loading}
            aria-invalid={!!errors.username}
          />
        </div>
        <p className="small hint flex justify-end">
          <Link to="/forgot-username">{t('auth.login.forgotUsername')}</Link>
        </p>
      </Field>

      <Field id="passwordInput" label={t('auth.login.passwordLabel')} req err={errors.password}>
        <div className="fld has-eye">
          <Lock size={18} aria-hidden />
          <input
            id="passwordInput"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder={t('auth.login.passwordPlaceholder')}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password || errors.form) setErrors({});
            }}
            disabled={loading}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            className="eye"
            aria-label={showPassword ? t('auth.login.hidePassword') : t('auth.login.showPassword')}
            onClick={() => setShowPassword((v) => !v)}
            disabled={loading}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <p className="small hint flex justify-end">
          <Link to="/forgot-password">{t('auth.login.forgotPassword')}</Link>
        </p>
      </Field>

      <label htmlFor="cap">
        {t('auth.login.captchaLabel')} <span aria-hidden>*</span>
      </label>
      <div className="captcha-row">
        <span className="captcha-img" aria-label={`Captcha ${cap.split('').join(' ')}`}>
          {cap}
        </span>
        <button
          type="button"
          className="icon sm"
          aria-label={t('auth.login.refreshCaptcha')}
          onClick={refreshCaptcha}
          disabled={loading}
        >
          <RefreshCw size={18} />
        </button>
      </div>
      <div className="fld">
        <KeyRound size={18} aria-hidden />
        <input
          id="cap"
          autoComplete="off"
          maxLength={5}
          placeholder={t('auth.login.captchaPlaceholder')}
          value={capIn}
          onChange={(e) => {
            setCapIn(e.target.value);
            if (errors.cap || errors.form) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.cap;
                delete next.form;
                return next;
              });
            }
          }}
          disabled={loading}
          aria-invalid={!!errors.cap}
        />
      </div>
      <p className="err" role={errors.cap ? 'alert' : undefined}>
        {errors.cap && `⚠ ${errors.cap}`}
      </p>

      <button
        className="btn big wide row align-center justify-center gap-1"
        type="submit"
        disabled={isSubmitDisabled}
        style={{ display: 'flex' }}
      >
        {loading && <Loader variant="inline" size="sm" />}
        <span>{loading ? t('auth.login.checkingDetails') : t('auth.login.signInBtn')}</span>
      </button>

      <div className="row align-center gap-1 my-sm" aria-hidden>
        <hr style={{ flex: 1, border: 0, borderTop: '1px solid var(--color-border, #d1d5db)' }} />
        <span className="small muted">{t('auth.login.orDivider')}</span>
        <hr style={{ flex: 1, border: 0, borderTop: '1px solid var(--color-border, #d1d5db)' }} />
      </div>
      <DigiLockerButton mode="LOGIN" disabled={loading} />
      <p className="small hint" style={{ marginTop: '.4rem' }}>
        {t('auth.login.digiLockerHint')}
      </p>
      <EntityLockerButton disabled={loading} />
      <p className="small hint" style={{ marginTop: '.4rem' }}>
        {t('auth.login.entityLockerHint')}
      </p>

      {/* {SHOW_DEMO_ACCOUNTS && ( */}
      <details className="av2-demo">
        <summary>
          <span>{t('auth.login.demoSummary')}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        <p className="av2-demo-note">{t('auth.login.demoNote')}</p>
        <div className="av2-demo-grid">
          {TEST_ACCOUNTS.map((account) => {
            const Icon = account.icon;
            const selected = account.username === activeAccount;
            return (
              <button
                key={`${account.role}-${account.username}`}
                type="button"
                className={`av2-demo-tile ${selected ? 'is-selected' : ''}`}
                onClick={() => pickAccount(account)}
                aria-pressed={selected}
                title={account.label}
              >
                <span className="av2-demo-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="av2-demo-text">
                  <span className="av2-demo-tag">{account.tag}</span>
                  <span className="av2-demo-label">{account.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </details>
      {/* )} */}
    </form>
  );
}