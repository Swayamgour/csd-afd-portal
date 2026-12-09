import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  User, CreditCard, Mail, Lock, Phone, IdCard, ShieldCheck, CheckCircle2, Clock, AlertCircle, Eye, EyeOff
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleNavigatePath } from '../../permissions/roles.js';
import { setCredentials } from '../../redux/slices/authSlice.js';
import {
  useSendOtpMutation,
  useDigilockerCompleteRegistrationMutation,
} from '../../redux/api/authApi.js';
import EmailOtpModal from '../../components/modals/EmailOtpModal.jsx';
import { digilockerMessage, getDigiLockerBind } from '../../utils/digilocker.js';
import Loader from '../../components/common/Loader.jsx';
import { EMPLOYMENT_OPTIONS, ORGS, ENTITLEMENT, PAY_LEVELS } from '../../components/register';
import { useTranslation } from '../../i18n/index.js';

// same password rules as the normal registration form / backend
const PW_RULES = [
  [(p) => p.length >= 8, 'at least 8 characters'],
  [(p) => /[A-Z]/.test(p), 'an uppercase letter'],
  [(p) => /[a-z]/.test(p), 'a lowercase letter'],
  [(p) => /\d/.test(p), 'a number'],
];

const toDateInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10);
};

function Field({ id, label, req, hint, err, children }) {
  return (
    <div className="fgrp">
      <label htmlFor={id}>
        {label}
        {req && <span className="req-star" aria-hidden> *</span>}
      </label>
      {children}
      {hint && <p className="small hint">{hint}</p>}
      <p className="err" role={err ? 'alert' : undefined}>{err && `⚠ ${err}`}</p>
    </div>
  );
}

function validate(f) {
  const x = {};
  if (!/^[A-Za-z .]{2,}$/.test(f.name.trim())) x.name = 'Enter your name as printed on the canteen card (alphabets only).';
  if (!f.dob) x.dob = 'Select your date of birth.';
  if (!/^(GA|GB|GC|GE|GM|GR)\d{14}[A-Za-z]\d{2}$/i.test(f.cardId.trim())) x.cardId = 'Enter a valid 19 character Card ID (e.g. GA01052027551000J00).';
  if (!/^\d{16}$/.test(f.chip.trim())) x.chip = 'Enter the 16 digit chip number.';
  if (!f.employment) x.employment = 'Select employment status.';
  if (!f.org) x.org = 'Select organization.';
  if (!f.doe) x.doe = 'Select date of enrollment / commissioning.';
  const empStatus = EMPLOYMENT_OPTIONS.find((o) => o.value === f.employment)?.status;
  if (empStatus === 'RETIRED' && !f.dor) x.dor = 'Select date of retirement.';
  if (!f.entitlement) x.entitlement = 'Select entitlement category.';
  if (!f.payLevel) x.payLevel = 'Select pay level.';
  if (!/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(f.pan.trim())) x.pan = 'Enter a valid PAN number.';
  if (!/^[A-Za-z0-9]{3,}$/.test(f.username)) x.username = 'Use letters and numbers only (min 3).';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) x.email = 'Enter a valid email address.';
  if (!/^[6-9]\d{9}$/.test(f.mobile)) x.mobile = 'Enter a valid 10 digit mobile number.';
  if (f.setPassword) {
    const missing = PW_RULES.filter(([t]) => !t(f.pw)).map(([, m]) => m);
    if (missing.length) x.pw = `Password needs: ${missing.join(', ')}.`;
    if (f.pwC !== f.pw) x.pwC = 'Passwords do not match.';
  }
  if (!f.agree) x.agree = 'Please accept the terms of use and privacy policy.';
  return x;
}

const ERROR_CODE_FIELD = {
  USERNAME_EXISTS: ['username', 'Username is already registered. Please choose another.'],
  EMAIL_EXISTS: ['email', 'Email is already registered.'],
  MOBILE_EXISTS: ['mobile', 'Mobile number is already registered.'],
  CARD_ID_EXISTS: ['cardId', 'Card ID is already registered in the portal.'],
  CHIP_NUMBER_EXISTS: ['chip', 'Chip number is already registered.'],
  PAN_EXISTS: ['pan', 'PAN number is already registered.'],
};

/**
 * Second half of "Register with DigiLocker": name / DOB come from DigiLocker (shown as verified),
 * the rest is the usual canteen-card + service details. The beneficiary account is created as
 * PENDING - the CS Director approval workflow is unchanged.
 */
export default function DigiLockerRegisterForm({ ticket, info }) {
  const { isHindi, locale } = useTranslation();
  const [f, setF] = useState({
    name: info?.name || '',
    dob: toDateInput(info?.dob),
    cardId: '', chip: '', employment: '', org: '', doe: '', dor: '', entitlement: '', payLevel: '',
    pan: info?.panNumber || '', ppo: '', username: '', email: info?.email || '', mobile: info?.mobile || '',
    setPassword: false, pw: '', pwC: '', agree: false,
  });
  const [errs, setErrs] = useState({});
  const [banner, setBanner] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showSecret, setShowSecret] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { login } = useAuth();
  const [sendOtp] = useSendOtpMutation();
  const [completeRegistration, { isLoading: registering }] = useDigilockerCompleteRegistrationMutation();

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((p) => ({ ...p, [k]: v }));
    if (errs[k] || banner) {
      setErrs((p) => { const n = { ...p }; delete n[k]; return n; });
      setBanner('');
    }
  };
  const upper = (k) => (e) => set(k)({ target: { type: 'text', value: e.target.value.toUpperCase() } });

  const submit = async (e) => {
    e.preventDefault();
    const x = validate(f);
    setErrs(x);
    if (Object.keys(x).length) {
      setBanner('Please correct the highlighted fields to continue.');
      document.getElementById('dlrh')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setSending(true);
    setBanner('');
    try {
      const res = await sendOtp({ target: f.email.trim().toLowerCase(), purpose: 'REGISTER_EMAIL' }).unwrap();
      setDevOtp(res?.data?.devOtp || res?.devOtp || '');
      setOtpOpen(true);
    } catch (err) {
      setBanner(err?.data?.message || err?.message || 'Could not send the verification email. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const onOtpVerified = async (otp) => {
    const empOpt = EMPLOYMENT_OPTIONS.find((o) => o.value === f.employment);
    const body = {
      ticket,
      bind: getDigiLockerBind(),
      name: f.name.trim(),
      dob: f.dob,
      cardId: f.cardId.trim().toUpperCase(),
      chipNumber: f.chip.trim(),
      employmentStatus: empOpt?.status || 'SERVING',
      organization: f.org,
      dateOfEnrollment: f.doe || undefined,
      dateOfRetirement: f.dor || undefined,
      entitlement: f.entitlement,
      payLevel: f.payLevel,
      ppo: f.ppo.trim() || undefined,
      pan: f.pan.trim().toUpperCase(),
      username: f.username.trim().toLowerCase(),
      email: f.email.trim().toLowerCase(),
      mobile: f.mobile.trim(),
      ...(f.setPassword ? { password: f.pw } : {}),
      emailOtp: otp,
      category: empOpt?.category || 'OTHER',
    };
    try {
      const res = await completeRegistration(body).unwrap();
      const accessToken = res.accessToken || res.token;
      if (res.user && accessToken) {
        dispatch(setCredentials({ user: res.user, token: accessToken }));
        await login({ authenticatedUser: res.user, authenticatedToken: accessToken, refreshToken: res.refreshToken });
      }
      setOtpOpen(false);
      setDone({ identityReviewRequired: !!res.identityReviewRequired, role: res.user?.role || 'beneficiary' });
    } catch (err) {
      const code = err?.data?.code;
      const msg = digilockerMessage(code, err?.data?.message || err?.message || 'Registration could not be completed.');
      if (code && String(code).includes('OTP')) throw new Error(msg); // keep the OTP box open
      setOtpOpen(false);
      const mapped = ERROR_CODE_FIELD[code];
      if (mapped) setErrs((p) => ({ ...p, [mapped[0]]: mapped[1] }));
      setBanner(msg);
      document.getElementById('dlrh')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (['DIGILOCKER_TICKET_INVALID', 'DIGILOCKER_ALREADY_REGISTERED'].includes(code)) {
        setBanner(`${msg} Please go back and start again.`);
      }
      throw new Error(msg);
    }
  };

  if (done) {
    return (
      <div className="panel logincard authcard reg-success-card">
        <div className="reg-success-icon-wrap"><CheckCircle2 size={40} /></div>
        <h1 className="reg-success-title">{isHindi ? 'पंजीकरण सफल रहा!' : 'Registration Successful!'}</h1>
        <div className="reg-success-badge"><ShieldCheck size={16} /> {isHindi ? 'डिजिलॉकर द्वारा पहचान सत्यापित' : 'Identity verified with DigiLocker'}</div>
        <div className="reg-pending-alert">
          <div className="row align-center gap-1 mb-1">
            <Clock size={20} color="var(--color-warning)" />
            <strong className="reg-pending-title">{isHindi ? 'खाता स्थिति: सीएस निदेशक अनुमोदन लंबित' : 'Account Status: PENDING CS DIRECTOR APPROVAL'}</strong>
          </div>
          <p className="reg-pending-desc">
            {isHindi ? (
              <>आपका खाता सक्रिय है और आप उत्पाद देख सकते हैं। सीएस निदेशक द्वारा पंजीकरण स्वीकृत करने के बाद <strong>मांग सृजन</strong> प्रारंभ होगा। डिजिलॉकर सत्यापन इस अनुमोदन का स्थान नहीं लेता।</>
            ) : (
              <>Your account is active and you can browse products. <strong>Demand generation</strong> opens after the CS Director approves your registration. DigiLocker verification does not replace this approval.</>
            )}
          </p>
          {done.identityReviewRequired && (
            <p className="reg-pending-desc">
              {isHindi
                ? 'आपके द्वारा दर्ज नाम / जन्म तिथि डिजिलॉकर रिकॉर्ड से भिन्न है, इसलिए स्वीकृतकर्ता अधिकारी इसकी मैन्युअल समीक्षा करेंगे।'
                : 'The name / date of birth you entered differs from your DigiLocker record, so the approving officer will review it manually.'}
            </p>
          )}
        </div>
        <button type="button" className="btn big wide" onClick={() => navigate(getRoleNavigatePath(done.role), { replace: true })}>
          {isHindi ? 'मेरे डैशबोर्ड पर जाएं' : 'Go to my dashboard'}
        </button>
      </div>
    );
  }

  return (
    <form className="panel logincard authcard" onSubmit={submit} noValidate aria-labelledby="dlrh">
      <div className="between">
        <Link to="/register" className="vli">{isHindi ? 'इसके बजाय सामान्य पंजीकरण उपयोग करें' : 'Use the standard registration instead'}</Link>
      </div>
      <h1 id="dlrh">{isHindi ? 'डिजिलॉकर से पंजीकरण करें' : 'Register with DigiLocker'}</h1>

      <div className="alert-banner success small mb-3 row align-center gap-1" role="status">
        <ShieldCheck size={18} className="flex-shrink-0" />
        <span>
          {isHindi ? 'डिजिलॉकर द्वारा सत्यापित' : 'Verified by DigiLocker'}{info?.name ? <>: <strong>{info.name}</strong></> : ''}
          {info?.dob ? <> · {isHindi ? 'जन्म तिथि' : 'DOB'} <strong>{new Date(info.dob).toLocaleDateString(locale)}</strong></> : ''}
          {info?.eaadhaar ? <> · <strong>{isHindi ? 'ई-आधार लिंक' : 'eAadhaar Linked'}</strong></> : ''}
        </span>
      </div>
      <p className="reg-warn">
        {isHindi
          ? 'अपना नाम और जन्म तिथि ठीक कैंटीन कार्ड के अनुसार दर्ज करें। सेवा संख्या / रैंक का उपयोग न करें। डिजिलॉकर रिकॉर्ड से अंतर होने पर आपका पंजीकरण मैन्युअल समीक्षा के लिए भेजा जाएगा।'
          : 'Enter your name and date of birth exactly as on your canteen card. Do not use service number / rank. If they differ from your DigiLocker record, your registration is flagged for manual review.'}
      </p>

      {banner && (
        <div className="alert-banner danger mb-3 row align-center gap-1" role="alert">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      <div className="reg-grid">
        <Field id="dl-name" label={isHindi ? 'लाभार्थी का नाम' : 'Beneficiary name'} req err={errs.name}>
          <div className="fld"><User size={18} aria-hidden />
            <input id="dl-name" value={f.name} onChange={set('name')} autoComplete="name" />
          </div>
        </Field>
        <Field id="dl-dob" label={isHindi ? 'जन्म तिथि' : 'Date of birth'} req err={errs.dob}>
          <input id="dl-dob" type="date" value={f.dob} onChange={set('dob')} readOnly={Boolean(info?.dob)} max={new Date().toISOString().slice(0, 10)} />
        </Field>
        <Field id="dl-card" label={isHindi ? 'ग्रॉसरी कार्ड आईडी' : 'Grocery Card ID'} req err={errs.cardId} hint={isHindi ? '19 वर्ण, GA/GB/GC/GE/GM/GR से शुरू।' : '19 characters, starts with GA/GB/GC/GE/GM/GR.'}>
          <div className="fld has-eye"><CreditCard size={18} aria-hidden />
            <input id="dl-card" type={showSecret ? 'text' : 'password'} autoComplete="off" maxLength={19} value={f.cardId} onChange={upper('cardId')} />
            <button type="button" className="eye" aria-label={showSecret ? (isHindi ? 'छिपाएं' : 'Hide') : (isHindi ? 'दिखाएं' : 'Show')} onClick={() => setShowSecret((v) => !v)}>
              {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        <Field id="dl-chip" label={isHindi ? 'चिप नंबर' : 'Chip number'} req err={errs.chip} hint={isHindi ? '16 अंक, ग्रॉसरी कार्ड के पीछे।' : '16 digits, on the back of the grocery card.'}>
          <div className="fld"><IdCard size={18} aria-hidden />
            <input id="dl-chip" inputMode="numeric" autoComplete="off" maxLength={16} value={f.chip} onChange={set('chip')} />
          </div>
        </Field>
        <Field id="dl-emp" label={isHindi ? 'सेवा स्थिति' : 'Employment status'} req err={errs.employment}>
          <select id="dl-emp" value={f.employment} onChange={set('employment')}>
            <option value="">{isHindi ? 'चुनें' : 'Select'}</option>
            {EMPLOYMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field id="dl-org" label={isHindi ? 'संगठन / बल' : 'Organization'} req err={errs.org}>
          <select id="dl-org" value={f.org} onChange={set('org')}>
            <option value="">{isHindi ? 'चुनें' : 'Select'}</option>
            {ORGS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field id="dl-doe" label={isHindi ? 'नामांकन / कमीशनिंग तिथि' : 'Date of enrollment / commissioning'} req err={errs.doe}>
          <input id="dl-doe" type="date" value={f.doe} onChange={set('doe')} />
        </Field>
        <Field id="dl-dor" label={isHindi ? 'सेवानिवृत्ति तिथि' : 'Date of retirement'} req={EMPLOYMENT_OPTIONS.find((o) => o.value === f.employment)?.status === 'RETIRED'} err={errs.dor}>
          <input id="dl-dor" type="date" value={f.dor} onChange={set('dor')} />
        </Field>
        <Field id="dl-ent" label={isHindi ? 'पात्रता श्रेणी' : 'Entitlement category'} req err={errs.entitlement}>
          <select id="dl-ent" value={f.entitlement} onChange={set('entitlement')}>
            <option value="">{isHindi ? 'चुनें' : 'Select'}</option>
            {ENTITLEMENT.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field id="dl-pl" label={isHindi ? 'वेतन स्तर (Pay Level)' : 'Pay level'} req err={errs.payLevel}>
          <select id="dl-pl" value={f.payLevel} onChange={set('payLevel')}>
            <option value="">{isHindi ? 'चुनें' : 'Select'}</option>
            {PAY_LEVELS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field id="dl-pan" label={isHindi ? 'पैन नंबर (PAN)' : 'PAN number'} req err={errs.pan}>
          <input id="dl-pan" autoComplete="off" maxLength={10} value={f.pan} onChange={upper('pan')} />
        </Field>
        <Field id="dl-ppo" label={isHindi ? 'पीपीओ संख्या' : 'PPO number'} err={errs.ppo}>
          <input id="dl-ppo" autoComplete="off" value={f.ppo} onChange={set('ppo')} />
        </Field>
        <Field id="dl-user" label={isHindi ? 'यूज़रनेम चुनें' : 'Choose a username'} req err={errs.username}>
          <div className="fld"><User size={18} aria-hidden />
            <input id="dl-user" autoComplete="username" value={f.username} onChange={set('username')} />
          </div>
        </Field>
        <Field id="dl-mobile" label={isHindi ? 'मोबाइल नंबर' : 'Mobile number'} req err={errs.mobile}>
          <div className="fld"><Phone size={18} aria-hidden />
            <input id="dl-mobile" inputMode="numeric" maxLength={10} autoComplete="tel" value={f.mobile} onChange={set('mobile')} />
          </div>
        </Field>
        <Field id="dl-email" label={isHindi ? 'ईमेल पता' : 'Email address'} req err={errs.email} hint={isHindi ? 'यहां 6-अंकीय सत्यापन कोड भेजा जाएगा।' : 'A 6-digit verification code will be sent here.'}>
          <div className="fld"><Mail size={18} aria-hidden />
            <input id="dl-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} />
          </div>
        </Field>
      </div>

      <label className="checkbox-label row align-center gap-1 mb-2">
        <input type="checkbox" checked={f.setPassword} onChange={set('setPassword')} />
        <span className="small">{isHindi ? 'पासवर्ड भी सेट करें (वैकल्पिक)। इसके बिना आप हमेशा डिजिलॉकर से लॉगिन करेंगे।' : 'Also set a password (optional). Without one you will always sign in with DigiLocker.'}</span>
      </label>
      {f.setPassword && (
        <div className="reg-grid">
          <Field id="dl-pw" label={isHindi ? 'पासवर्ड' : 'Password'} req err={errs.pw}>
            <div className="fld has-eye"><Lock size={18} aria-hidden />
              <input id="dl-pw" type={showPw ? 'text' : 'password'} autoComplete="new-password" value={f.pw} onChange={set('pw')} />
              <button type="button" className="eye" aria-label={showPw ? (isHindi ? 'पासवर्ड छिपाएं' : 'Hide password') : (isHindi ? 'पासवर्ड दिखाएं' : 'Show password')} onClick={() => setShowPw((v) => !v)}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>
          <Field id="dl-pwc" label={isHindi ? 'पासवर्ड की पुष्टि करें' : 'Confirm password'} req err={errs.pwC}>
            <div className="fld"><Lock size={18} aria-hidden />
              <input id="dl-pwc" type="password" autoComplete="new-password" value={f.pwC} onChange={set('pwC')} />
            </div>
          </Field>
        </div>
      )}

      <label className="checkbox-label row align-center gap-1 mb-1">
        <input type="checkbox" checked={f.agree} onChange={set('agree')} />
        <span className="small">
          {isHindi ? (
            <>मैं <Link to="/info/terms">उपयोग की शर्तों</Link> और <Link to="/info/privacy">गोपनीयता नीति</Link> को स्वीकार करता/करती हूँ।</>
          ) : (
            <>I accept the <Link to="/info/terms">Terms of Use</Link> and <Link to="/info/privacy">Privacy Policy</Link>.</>
          )}
        </span>
      </label>
      <p className="err" role={errs.agree ? 'alert' : undefined}>{errs.agree && `⚠ ${errs.agree}`}</p>

      <button className="btn big wide row align-center justify-center gap-1" type="submit" disabled={sending || registering} style={{ display: 'flex' }}>
        {(sending || registering) && <Loader variant="inline" size="sm" />}
        <span>{sending ? (isHindi ? 'सत्यापन कोड भेजा जा रहा है…' : 'Sending verification code…') : (isHindi ? 'ईमेल सत्यापित करें और पंजीकरण पूरा करें' : 'Verify email & complete registration')}</span>
      </button>

      <EmailOtpModal
        isOpen={otpOpen}
        onClose={() => setOtpOpen(false)}
        email={f.email}
        name={f.name}
        devOtp={devOtp}
        onVerified={onOtpVerified}
        onResendOtp={async () => {
          const res = await sendOtp({ target: f.email.trim().toLowerCase(), purpose: 'REGISTER_EMAIL' }).unwrap();
          const nextOtp = res?.data?.devOtp || res?.devOtp || '';
          setDevOtp(nextOtp);
          return nextOtp;
        }}
        isSubmitting={registering}
      />
    </form>
  );
}
