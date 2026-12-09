import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail, ArrowLeft, RefreshCw, KeyRound, CheckCircle2, AlertCircle, Clock, User
} from 'lucide-react';
import AuthArt from '../../pages/AuthArt.jsx';
import { useForgotUsernameMutation, useVerifyForgotUsernameMutation } from '../../redux/api/authApi.js';
import { makeCaptcha } from '../../utils/captcha.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

function Field({ id, label, req, hint, err, children }) {
  return (
    <div className="fgrp">
      <label htmlFor={id}>
        {label}
        {req && <span aria-hidden> *</span>}
      </label>
      {children}
      {hint && <p className="small hint">{hint}</p>}
      <p className="err" role={err ? 'alert' : undefined}>
        {err && `⚠ ${err}`}
      </p>
    </div>
  );
}

export default function ForgotUsername() {
  const { t, isHindi } = useTranslation();
  const [forgotUsername] = useForgotUsernameMutation();
  const [verifyForgotUsername] = useVerifyForgotUsernameMutation();
  const navigate = useNavigate();

  // 'request' | 'verify' | 'success'
  const [step, setStep] = useState('request');

  // Step 1: Email & Captcha
  const [email, setEmail] = useState('');
  const [cap, setCap] = useState(makeCaptcha);
  const [capIn, setCapIn] = useState('');

  // Step 2: OTP Verification
  const [maskedEmail, setMaskedEmail] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(30);
  const [resending, setResending] = useState(false);

  // Step 3: Success Result
  const [recoveredUsername, setRecoveredUsername] = useState('');

  // Common Feedback
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const otpInputRefs = useRef([]);

  const refreshCaptcha = () => {
    setCap(makeCaptcha());
    setCapIn('');
  };

  // Cooldown countdown timer for OTP resend
  useEffect(() => {
    if (step !== 'verify' || cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, cooldown]);

  // Handle OTP digit box changes
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (errors.otp || errors.form) {
      setErrors((prev) => {
        const u = { ...prev };
        delete u.otp;
        delete u.form;
        return u;
      });
    }

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pasted)) {
      setOtp(pasted.split(''));
      otpInputRefs.current[5]?.focus();
      if (errors.otp || errors.form) {
        setErrors((prev) => {
          const u = { ...prev };
          delete u.otp;
          delete u.form;
          return u;
        });
      }
    }
  };

  // STEP 1: Request OTP with registered email
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const errs = {};
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      errs.email = 'Please enter your registered Email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!capIn.trim()) {
      errs.cap = 'Enter the captcha text.';
    } else if (capIn.trim() !== cap) {
      errs.cap = 'Captcha does not match. Try again.';
      refreshCaptcha();
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setErrors({});
    try {
      const res = await forgotUsername({ email: cleanEmail }).unwrap();
      const targetMasked = res.data?.maskedEmail || res.maskedEmail || cleanEmail;
      setMaskedEmail(targetMasked);
      if (res.data?.devOtp || res.devOtp) {
        setDevOtp(res.data?.devOtp || res.devOtp);
      }
      setStep('verify');
      setCooldown(30);
      setSuccessMsg(`A 6-digit verification code has been dispatched to ${targetMasked}.`);
    } catch (err) {
      setErrors({ form: err?.data?.message || 'Unable to process your request. Please check your registered email.' });
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setErrors({});
    setSuccessMsg('');
    try {
      const res = await forgotUsername({ email: email.trim().toLowerCase() }).unwrap();
      setCooldown(30);
      if (res.data?.devOtp || res.devOtp) {
        setDevOtp(res.data?.devOtp || res.devOtp);
      }
      setSuccessMsg(`A fresh 6-digit verification code has been dispatched to ${maskedEmail || email}.`);
    } catch (err) {
      setErrors({ form: err?.data?.message || 'Failed to dispatch a fresh OTP. Please try again.' });
    } finally {
      setResending(false);
    }
  };

  // STEP 2: Verify OTP & dispatch username to email
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setErrors({ otp: 'Please enter all 6 digits of the OTP.' });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      const res = await verifyForgotUsername({
        email: email.trim().toLowerCase(),
        otp: fullOtp
      }).unwrap();
      const username = res.data?.username || res.username || '';
      setRecoveredUsername(username);
      setStep('success');
    } catch (err) {
      setErrors({ form: err?.data?.message || 'Invalid or expired OTP. Please check the code and try again.' });
    } finally {
      setLoading(false);
    }
  };

  const isRequestDisabled = loading || !email.trim() || !capIn.trim();
  const isVerifyDisabled = loading || otp.join('').length !== 6;

  return (
    <div className="wrap auth">
      <AuthArt
        title={isHindi ? 'अपना यूज़रनेम पुनर्प्राप्त करें' : 'Recover Your Username'}
        text={isHindi ? 'अपना यूज़रनेम और खाता विवरण प्राप्त करने के लिए OTP द्वारा अपना पंजीकृत ईमेल पता सत्यापित करें।' : 'Verify your registered email address with OTP to receive your Username and account credentials.'}
      />

      {/* STEP 1: ENTER REGISTERED EMAIL & CAPTCHA */}
      {step === 'request' && (
        <form className="panel logincard authcard" onSubmit={handleRequestOtp} noValidate aria-labelledby="uh">
          <div className="between">
            <Link to="/login" className="vli">
              {isHindi ? '← लॉगिन पर वापस जाएं' : '← Back to Sign In'}
            </Link>
            <button type="button" className="circle" aria-label={t('common.back')} onClick={() => navigate('/login')}>
              <ArrowLeft />
            </button>
          </div>

          <h1 id="uh">{t('auth.recovery.forgotUsernameTitle')}</h1>
          <p className="reg-warn" style={{ color: 'var(--brand)', background: '#f0f7ff', border: '1px solid #bfdbfe', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
            {isHindi ? 'अपना पंजीकृत ईमेल पता दर्ज करें। आपका यूज़रनेम भेजने से पहले हम इसे 6-अंकीय OTP कोड से सत्यापित करेंगे।' : 'Enter your registered email address. We will verify it with a 6-digit OTP code before sending your Username.'}
          </p>

          {errors.form && (
            <div className="alert-banner danger small mb-3 row align-center gap-1" role="alert">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          {/* EMAIL FIELD */}
          <Field id="emailInput" label={isHindi ? 'पंजीकृत ईमेल पता' : 'Registered Email Address'} req err={errors.email}>
            <div className="fld">
              <Mail size={18} aria-hidden />
              <input
                id="emailInput"
                type="email"
                autoComplete="email"
                placeholder="e.g. officer@gov.in or yourname@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email || errors.form) setErrors({});
                }}
                disabled={loading}
                aria-invalid={!!errors.email}
              />
            </div>
          </Field>

          {/* CAPTCHA FIELD */}
          <Field id="cap" label={t('auth.login.captchaLabel')} req err={errors.cap}>
            <div className="captcha-row">
              <span
                className="captcha-img"
                aria-label={`Captcha ${cap.split('').join(' ')}`}
              >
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
                      const updated = { ...prev };
                      delete updated.cap;
                      delete updated.form;
                      return updated;
                    });
                  }
                }}
                disabled={loading}
                aria-invalid={!!errors.cap}
              />
            </div>
          </Field>

          {/* SUBMIT BUTTON */}
          <button
            className="btn big wide row align-center justify-center gap-1 mt-2"
            type="submit"
            disabled={isRequestDisabled}
          >
            {loading && <Loader variant="inline" size="sm" />}
            <span>{loading ? 'Validating Email...' : 'Send Verification OTP'}</span>
          </button>
        </form>
      )}

      {/* STEP 2: VERIFY OTP & DISPATCH USERNAME */}
      {step === 'verify' && (
        <form className="panel logincard authcard" onSubmit={handleVerifyOtp} noValidate aria-labelledby="vh">
          <div className="between">
            <button
              type="button"
              className="otp-link-btn"
              onClick={() => {
                setStep('request');
                setOtp(['', '', '', '', '', '']);
                setErrors({});
                setSuccessMsg('');
              }}
            >
              ← Change Email
            </button>
            <button
              type="button"
              className="circle"
              aria-label="Go back"
              onClick={() => setStep('request')}
            >
              <ArrowLeft />
            </button>
          </div>

          <h1 id="vh">Verify Security OTP</h1>
          <p className="reg-warn" style={{ color: '#065f46', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
            A 6-digit OTP has been dispatched to <strong>{maskedEmail}</strong>. Verify OTP to receive your registered Username on this email.
          </p>

          {/* DEV OTP HELPER FOR EASY TESTING */}
          {devOtp && (
            <div className="dev-otp" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                <strong>Dev OTP:</strong> {devOtp}
              </span>
              <button
                type="button"
                className="otp-link-btn"
                onClick={() => {
                  setOtp(devOtp.split(''));
                  setErrors({});
                }}
              >
                Auto-fill
              </button>
            </div>
          )}

          {successMsg && (
            <div className="alert-banner success small mb-3" role="status">
              <span>{successMsg}</span>
            </div>
          )}

          {errors.form && (
            <div className="alert-banner danger small mb-3 row align-center gap-1" role="alert">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          {/* 6-DIGIT OTP FIELD */}
          <div className="fgrp">
            <label>
              6-Digit Security OTP <span aria-hidden>*</span>
            </label>
            <div className="otp-inputs-row" onPaste={handleOtpPaste}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (otpInputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className="otp-digit-input"
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  disabled={loading}
                  aria-label={`Digit ${idx + 1}`}
                />
              ))}
            </div>
            <p className="err" role={errors.otp ? 'alert' : undefined}>
              {errors.otp && `⚠ ${errors.otp}`}
            </p>
            <div className="between text-xs mt-1" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-muted">
                {cooldown > 0 ? (
                  <>
                    <Clock size={12} className="inline mr-1" />
                    {isHindi ? `${cooldown}s में पुनः भेजें` : `Resend in ${cooldown}s`}
                  </>
                ) : (
                  (isHindi ? 'OTP प्राप्त नहीं हुआ?' : 'Did not receive OTP?')
                )}
              </span>
              <button
                type="button"
                className="otp-link-btn"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || resending}
              >
                {resending ? (isHindi ? 'भेजा जा रहा है...' : 'Sending...') : t('auth.recovery.resendOtp')}
              </button>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            className="btn big wide row align-center justify-center gap-1 mt-2"
            type="submit"
            disabled={isVerifyDisabled}
          >
            {loading && <Loader variant="inline" size="sm" />}
            <span>{loading ? (isHindi ? 'OTP सत्यापित हो रहा है...' : 'Verifying OTP...') : (isHindi ? 'OTP सत्यापित करें और यूज़रनेम भेजें' : 'Verify OTP & Send Username')}</span>
          </button>
        </form>
      )}

      {/* STEP 3: SUCCESS CONFIRMATION & USERNAME SENT */}
      {step === 'success' && (
        <div className="panel logincard authcard text-center py-xl">
          <div className="mb-3">
            <CheckCircle2 size={56} className="text-ok mx-auto" style={{ color: '#10b981', margin: '0 auto' }} />
          </div>

          <h1 style={{ marginBottom: '0.5rem' }}>{isHindi ? 'आपके ईमेल पर यूज़रनेम भेज दिया गया!' : 'Username Sent to Your Email!'}</h1>
          <p className="text-muted small mb-3" style={{ color: '#475569', fontSize: '0.9rem', lineHeight: '1.5' }}>
            {isHindi ? 'आपका सीएसडी एएफडी पोर्टल यूज़रनेम आपके पंजीकृत ईमेल पर सफलतापूर्वक भेज दिया गया है:' : 'Your CSD AFD Portal Username has been successfully sent to your registered email:'}
            <br />
            <strong style={{ color: '#1e293b' }}>{email}</strong>
          </p>

          {recoveredUsername && (
            <div
              className="panel p-3 my-md text-center"
              style={{
                background: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: '12px',
                padding: '1rem',
                margin: '1.2rem 0'
              }}
            >
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.25rem' }}>
                {isHindi ? 'आपका पंजीकृत यूज़रनेम / यूज़र आईडी' : 'Your Registered Username / User ID'}
              </span>
              <strong style={{ fontSize: '1.5rem', color: '#14532d', letterSpacing: '0.05em' }}>
                {recoveredUsername}
              </strong>
            </div>
          )}

          <p className="small text-muted mb-4" style={{ color: '#64748b', fontSize: '0.85rem' }}>
            {isHindi ? 'पुष्टिकरण ईमेल के लिए कृपया अपना इनबॉक्स (और स्पैम फ़ोल्डर) जांचें। अब आप इस यूज़रनेम से लॉगिन कर सकते हैं।' : 'Please check your inbox (and spam folder) for the confirmation email. You can now proceed to log in with this Username.'}
          </p>

          <Link
            to="/login"
            className="btn big wide primary row align-center justify-center gap-1"
            style={{ display: 'flex', textDecoration: 'none' }}
          >
            <User size={18} />
            <span>{isHindi ? 'लॉगिन पर जाएं' : 'Proceed to Sign In'}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
