import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input } from '../../components/common/Input.jsx';
import { WP_ROLES } from '../../permissions/roles.js';
import { calculatePasswordScore } from '../../services/user.service.js';
import OrgLinkFields, { ORG_ROLE_BY_WP, emptyOrgLink, validateOrgLink, orgLinkPayload } from '../org/OrgLinkFields.jsx';
import { useCreateOrgAccountMutation } from '../../redux/api/orgApi.js';
import { useCheckDuplicatesMutation } from '../../redux/api/authApi.js';
import { useCreateUserMutation } from '../../redux/api/adminApi.js';
import { User, Eye, EyeOff, RefreshCw, Copy, Check, ShieldCheck, AlertCircle, FileText, X, CheckCircle2, Layers } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';


export default function AdminAddUser() {
  const { isHindi } = useTranslation();
  const navigate = useNavigate();
  const [checkDuplicates] = useCheckDuplicatesMutation();
  const [createUser] = useCreateUserMutation();

  // ==========================================
  // 1. BASIC USER INFORMATION (table.form-table)
  // ==========================================
  const [userLogin, setUserLogin] = useState(''); // user_login (Username)
  const [email, setEmail] = useState(''); // email
  const [firstName, setFirstName] = useState(''); // first_name
  const [lastName, setLastName] = useState(''); // last_name
  const [url, setUrl] = useState(''); // url (Website)

  // Password & Security
  const [pass1, setPass1] = useState(''); // pass1
  const [pass2, setPass2] = useState(''); // pass2 (Repeat Password)
  const [showPassword, setShowPassword] = useState(false);
  const [pwWeak, setPwWeak] = useState(false); // pw_weak (Confirm use of weak password)
  const [copied, setCopied] = useState(false);

  // Send User Notification
  const [sendUserNotification, setSendUserNotification] = useState(true); // send_user_notification

  // Primary Role
  const [role, setRole] = useState('subscriber'); // role

  // Depot / URC / Dealer: organisation + login user are created together (POST /org-accounts)
  const orgRole = ORG_ROLE_BY_WP[role] || null;
  const [orgName, setOrgName] = useState('');
  const [orgCode, setOrgCode] = useState('');
  const [orgPhone, setOrgPhone] = useState('');
  const [orgCity, setOrgCity] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [orgLink, setOrgLink] = useState(emptyOrgLink());
  const [createOrgAccount] = useCreateOrgAccountMutation();

  // ==========================================
  // 2. USER ADD (ACF)
  // ==========================================
  const [createdByAdmin, setCreatedByAdmin] = useState('Yes'); // acf[field_60542fd29e0f1]

  // ==========================================
  // 3. USER DATA (ACF)
  // ==========================================
  const [defaultPasswordChanged, setDefaultPasswordChanged] = useState(''); // firsttimepasschange (field_5fca4363d6bee)
  const [denyReason, setDenyReason] = useState(''); // denyreason (field_5fd9e1fc632c5)
  const [statusChangeCount, setStatusChangeCount] = useState('0'); // status_change_count (field_5fdb2ed038cb3)
  const [userEditedCount, setUserEditedCount] = useState('0'); // user_edited_count (field_5ff445d166fc7)
  const [lastPurchase4Wheeler, setLastPurchase4Wheeler] = useState(''); // last_purchase_4_wheeler (field_5fdc59cbbd5ea)
  const [lastPurchase2Wheeler, setLastPurchase2Wheeler] = useState(''); // last_purchase_2_wheeler (field_5fdc5a06bd5eb)
  const [mobileVerified, setMobileVerified] = useState(false); // mobile_verified (field_600e9af981bb1)
  const [rateOurWebsite, setRateOurWebsite] = useState(0); // rate_our_website (field_656576103136d)
  const [feedbackComment, setFeedbackComment] = useState(''); // feedback_comment (field_656576d33136e)

  // ==========================================
  // 4. OTHER ROLES (User Role Editor - URE)
  // ==========================================
  const [otherRoles, setOtherRoles] = useState([]); // ure_select_other_roles
  const [otherRoleToAdd, setOtherRoleToAdd] = useState('');

  // UI Validation & Feedback States
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [emailAvailable, setEmailAvailable] = useState(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Generate cryptographically secure password
  const generatePassword = () => {
    const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lowers = 'abcdefghijkmnpqrstuvwxyz';
    const numbers = '23456789';
    const symbols = '!@#$%^&*-_=+';
    const all = uppers + lowers + numbers + symbols;

    const getRandomChar = (str) => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return str[arr[0] % str.length];
    };

    const pwdChars = [
      getRandomChar(uppers),
      getRandomChar(lowers),
      getRandomChar(numbers),
      getRandomChar(symbols),
    ];

    for (let i = 4; i < 16; i++) {
      pwdChars.push(getRandomChar(all));
    }

    // Cryptographic Fisher-Yates shuffle
    for (let i = pwdChars.length - 1; i > 0; i--) {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      const j = arr[0] % (i + 1);
      [pwdChars[i], pwdChars[j]] = [pwdChars[j], pwdChars[i]];
    }

    const pwd = pwdChars.join('');
    setPass1(pwd);
    setPass2(pwd);
    setShowPassword(true);
    setPwWeak(false);

    if (errors.pass1 || errors.pass2) {
      setErrors((prev) => ({ ...prev, pass1: null, pass2: null }));
    }
  };

  const copyPasswordToClipboard = () => {
    if (!pass1) return;
    navigator.clipboard?.writeText(pass1);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Live Debounced Username Duplicate Check
  useEffect(() => {
    if (!userLogin.trim()) {
      setUsernameAvailable(null);
      return;
    }
    const timer = setTimeout(async () => {
      setCheckingUsername(true);
      const exists = await checkDuplicates({ username: userLogin.trim() }).unwrap().then((r) => Boolean((r?.data?.conflicts || {}).username)).catch(() => false);
      setUsernameAvailable(!exists);
      setCheckingUsername(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [userLogin]);

  // Live Debounced Email Duplicate Check
  useEffect(() => {
    if (!email.trim() || !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,10})+$/.test(email.trim())) {
      setEmailAvailable(null);
      return;
    }
    const timer = setTimeout(async () => {
      setCheckingEmail(true);
      const exists = await checkDuplicates({ email: email.trim() }).unwrap().then((r) => Boolean((r?.data?.conflicts || {}).email)).catch(() => false);
      setEmailAvailable(!exists);
      setCheckingEmail(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [email]);

  // Other Roles management (URE)
  const handleAddOtherRole = (roleValue) => {
    if (!roleValue) return;
    if (roleValue === role) {
      alert(isHindi ? 'यह भूमिका पहले से प्राथमिक भूमिका के रूप में चयनित है।' : 'This role is already selected as the Primary Role.');
      return;
    }
    if (!otherRoles.includes(roleValue)) {
      setOtherRoles([...otherRoles, roleValue]);
    }
    setOtherRoleToAdd('');
  };

  const handleRemoveOtherRole = (roleValue) => {
    setOtherRoles(otherRoles.filter((r) => r !== roleValue));
  };

  const handlePrimaryRoleChange = (newRole) => {
    setRole(newRole);
    setOtherRoles(otherRoles.filter((r) => r !== newRole));
  };

  // Password strength calculation
  const score = calculatePasswordScore(pass1);
  const strengthLevels = [
    { label: isHindi ? 'बहुत कमज़ोर' : 'Very Weak', color: '#ef4444', width: '20%' },
    { label: isHindi ? 'कमज़ोर' : 'Weak', color: '#f97316', width: '40%' },
    { label: isHindi ? 'मध्यम' : 'Medium', color: '#eab308', width: '60%' },
    { label: isHindi ? 'अच्छा' : 'Good', color: '#3b82f6', width: '80%' },
    { label: isHindi ? 'मज़बूत' : 'Strong', color: '#10b981', width: '100%' }
  ];
  const currentStrength = strengthLevels[score] || strengthLevels[0];
  const isPasswordWeak = score <= 1 && pass1.length > 0;

  // Validation
  const validateForm = () => {
    const errs = {};
    if (!userLogin.trim()) {
      errs.userLogin = isHindi ? 'उपयोगकर्ता नाम आवश्यक है' : 'Username is required';
    } else if (userLogin.trim().length < 3) {
      errs.userLogin = isHindi ? 'उपयोगकर्ता नाम कम से कम 3 अक्षरों का होना चाहिए' : 'Username must be at least 3 characters';
    } else if (usernameAvailable === false) {
      errs.userLogin = isHindi ? 'यह उपयोगकर्ता नाम पहले से मौजूद है' : 'Username already exists';
    }

    if (!email.trim()) {
      errs.email = isHindi ? 'ईमेल आवश्यक है' : 'Email is required';
    } else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,10})+$/.test(email.trim())) {
      errs.email = isHindi ? 'कृपया एक मान्य ईमेल प्रारूप दर्ज करें' : 'Please provide a valid email format';
    } else if (emailAvailable === false) {
      errs.email = isHindi ? 'यह ईमेल पहले से मौजूद है' : 'Email already exists';
    }

    if (!pass1) {
      errs.pass1 = isHindi ? 'पासवर्ड आवश्यक है' : 'Password is required';
    } else if (pass1.length < 8) {
      errs.pass1 = isHindi ? 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए' : 'Password must be at least 8 characters';
    }

    if (pass2 && pass1 !== pass2) {
      errs.pass2 = isHindi ? 'पासवर्ड मेल नहीं खाते' : 'Passwords do not match';
    }

    if (isPasswordWeak && !pwWeak) {
      errs.pwWeak = isHindi ? 'इस पासवर्ड के साथ आगे बढ़ने के लिए कृपया "कमज़ोर पासवर्ड उपयोग की पुष्टि करें" चुनें।' : 'Please check "Confirm use of weak password" to proceed with this password.';
    }

    if (!role) {
      errs.role = isHindi ? 'भूमिका आवश्यक है' : 'Role is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!validateForm()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (orgRole) {
      const orgErr =
        (!orgName.trim() && (isHindi ? 'संगठन का नाम आवश्यक है।' : 'Organisation name is required.')) ||
        (!orgCode.trim() && (isHindi ? 'संगठन कोड आवश्यक है।' : 'Organisation code is required.')) ||
        validateOrgLink(orgRole, orgLink, isHindi);
      if (orgErr) {
        setSubmitError(orgErr);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setLoading(true);
      try {
        await createOrgAccount({
          role: orgRole,
          name: orgName.trim(),
          code: orgCode.trim(),
          username: userLogin.trim(),
          password: pass1,
          email: email.trim(),
          phone: orgPhone.trim() || undefined,
          city: orgCity.trim() || undefined,
          address: orgAddress.trim() || undefined,
          active: true,
          ...orgLinkPayload(orgRole, orgLink),
        }).unwrap();
        setLoading(false);
        navigate('/admin/users');
      } catch (err) {
        setLoading(false);
        const details = (err?.data?.details || []).map((d) => d.message).join(', ');
        setSubmitError([err?.data?.message || err?.message || (isHindi ? 'खाता बनाने में विफल' : 'Failed to create account'), details].filter(Boolean).join(': '));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setLoading(true);
    try {
      const payload = {
        username: userLogin.trim(),
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        website: url.trim(),
        password: pass1,
        role,
        otherRoles,
        sendNotification: Boolean(sendUserNotification),
        createdByAdmin: createdByAdmin === 'Yes',
        defaultPasswordChanged: defaultPasswordChanged || (pass1 ? 'Yes' : 'No'),
        reasonOfDenial: denyReason.trim(),
        statusChangeCount: Number(statusChangeCount) || 0,
        userEditedCount: Number(userEditedCount) || 0,
        lastDemand4Wheeler: lastPurchase4Wheeler || null,
        lastDemand2Wheeler: lastPurchase2Wheeler || null,
        mobileVerified: Boolean(mobileVerified),
        websiteRating: Number(rateOurWebsite) || 0,
        feedbackComment: feedbackComment.trim(),
        status: denyReason.trim() ? 'Denied' : 'Active'
      };

      await createUser({
        name: [payload.firstName, payload.lastName].filter(Boolean).join(' ') || payload.name || payload.username,
        email: payload.email,
        mobile: payload.mobile ? String(payload.mobile).replace(/[^0-9]/g, '').slice(-10) : undefined,
        role: String(payload.role || 'DEPOT').toUpperCase(),
        password: payload.password,
      }).unwrap();
      setLoading(false);
      navigate('/admin/users');
    } catch (err) {
      setLoading(false);
      setSubmitError(err?.data?.message || err.message || (isHindi ? 'उपयोगकर्ता खाता बनाने में विफल' : 'Failed to create user account'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const resetForm = () => {
    setUserLogin('');
    setEmail('');
    setFirstName('');
    setLastName('');
    setUrl('');
    setPass1('');
    setPass2('');
    setShowPassword(false);
    setPwWeak(false);
    setSendUserNotification(true);
    setRole('subscriber');
    setOrgName('');
    setOrgCode('');
    setOrgPhone('');
    setOrgCity('');
    setOrgAddress('');
    setOrgLink(emptyOrgLink());
    setCreatedByAdmin('Yes');
    setDefaultPasswordChanged('');
    setDenyReason('');
    setStatusChangeCount('0');
    setUserEditedCount('0');
    setLastPurchase4Wheeler('');
    setLastPurchase2Wheeler('');
    setMobileVerified(false);
    setRateOurWebsite(0);
    setFeedbackComment('');
    setOtherRoles([]);
    setOtherRoleToAdd('');
    setErrors({});
    setSubmitError('');
    setUsernameAvailable(null);
    setEmailAvailable(null);
  };

  const availableOtherRoles = WP_ROLES.filter(
    (r) => r.value !== role && !otherRoles.includes(r.value)
  );

  return (
    <div className="admin-add-user-page user-page-container">
      <PageHeader
        title={isHindi ? 'नया उपयोगकर्ता जोड़ें' : 'Add New User'}
        subtitle={isHindi ? 'नया उपयोगकर्ता बनाएं और संपूर्ण मेटाडेटा के साथ पोर्टल निर्देशिका में जोड़ें।' : 'Create a brand new user and add them to this site with complete metadata.'}
        breadcrumbs={[
          { label: isHindi ? 'सिस्टम एडमिन' : 'System Admin', href: '/admin/dashboard' },
          { label: isHindi ? 'उपयोगकर्ता' : 'Users', href: '/admin/users' },
          { label: isHindi ? 'नया उपयोगकर्ता जोड़ें' : 'Add New User' }
        ]}
        // actions={
        //   <div className="flex-gap-sm">
        //     <Button
        //       variant="outline"
        //       icon={ArrowLeft}
        //       onClick={() => navigate('/admin/users')}
        //     >
        //       Back to Users
        //     </Button>
        //     <Button
        //       variant="ghost"
        //       icon={RotateCcw}
        //       onClick={resetForm}
        //       disabled={loading}
        //     >
        //       Reset
        //     </Button>
        //     <Button
        //       icon={CheckCircle2}
        //       loading={loading}
        //       onClick={handleSubmit}
        //     >
        //       Add New User
        //     </Button>
        //   </div>
        // }
      />

      {submitError && (
        <div className="alert alert-danger row align-center gap-1 admin-alert-danger">
          <AlertCircle size={20} />
          <span className="font-medium">{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} id="createuser" name="createuser" className="validate" noValidate>
        {/* WordPress Core Security & Action Nonces */}
        <input name="action" type="hidden" value="createuser" />
        <input type="hidden" id="_wpnonce_create-user" name="_wpnonce_create-user" value="ecc468ef48" />
        <input type="hidden" name="_wp_http_referer" value="/wp-admin/user-new.php" />

        {/* ACF Form Meta Hidden Payload */}
        <div id="acf-form-data" className="acf-hidden d-none">
          <input type="hidden" id="_acf_screen" name="_acf_screen" value="user" />
          <input type="hidden" id="_acf_post_id" name="_acf_post_id" value="user_0" />
          <input type="hidden" id="_acf_validation" name="_acf_validation" value="1" />
          <input type="hidden" id="_acf_nonce" name="_acf_nonce" value="f82987c3e4" />
          <input type="hidden" id="_acf_changed" name="_acf_changed" value="0" />
        </div>

        <div className="add-user-layout-grid admin-user-layout-grid">
          {/* MAIN CONTENT AREA */}
          <div className="flex-col-gap-xl">

            {/* =========================================================
                SECTION 1: WORDPRESS BASIC USER INFORMATION (table.form-table)
                ========================================================= */}
            <div className="form-section-card">
              <div className="form-section-header">
                <User size={18} className="text-brand" />
                <h3 className="form-section-title">{isHindi ? 'बुनियादी उपयोगकर्ता जानकारी' : 'Basic User Information'}</h3>
              </div>

              <div className="form-grid-2">
                {/* Username (user_login) */}
                <div>
                  <Input
                    id="user_login"
                    name="user_login"
                    label={isHindi ? 'उपयोगकर्ता नाम' : 'Username'}
                    required
                    maxLength={60}
                    placeholder={isHindi ? 'अद्वितीय लॉगिन उपयोगकर्ता नाम दर्ज करें' : 'Enter unique login username'}
                    value={userLogin}
                    onChange={(e) => setUserLogin(e.target.value)}
                    error={errors.userLogin}
                    helperText={isHindi ? 'आवश्यक। अधिकतम 60 अक्षर।' : 'Required. Max 60 characters.'}
                  />
                  {checkingUsername && (
                    <span className="micro muted d-block mt-neg-xs">
                      {isHindi ? 'उपयोगकर्ता नाम की उपलब्धता जांची जा रही है...' : 'Checking username availability...'}
                    </span>
                  )}
                  {usernameAvailable === true && (
                    <span className="micro text-success flex-align-center-gap-xs mt-neg-xs">
                      <Check size={12} /> {isHindi ? 'उपयोगकर्ता नाम उपलब्ध है' : 'Username is available'}
                    </span>
                  )}
                  {usernameAvailable === false && (
                    <span className="micro text-danger flex-align-center-gap-xs mt-neg-xs">
                      <AlertCircle size={12} /> {isHindi ? 'यह उपयोगकर्ता नाम पहले से मौजूद है' : 'Username already exists'}
                    </span>
                  )}
                </div>

                {/* Email (email) */}
                <div>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    label={isHindi ? 'ईमेल' : 'Email'}
                    required
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={errors.email}
                    helperText={isHindi ? 'आवश्यक। आधिकारिक क्रेडेंशियल और सूचनाएं यहाँ भेजी जाएंगी।' : 'Required. Official credentials and notifications will be sent here.'}
                  />
                  {checkingEmail && (
                    <span className="micro muted d-block mt-neg-xs">
                      {isHindi ? 'ईमेल विशिष्टता जांची जा रही है...' : 'Checking email uniqueness...'}
                    </span>
                  )}
                  {emailAvailable === true && (
                    <span className="micro text-success flex-align-center-gap-xs mt-neg-xs">
                      <Check size={12} /> {isHindi ? 'ईमेल उपलब्ध है' : 'Email is available'}
                    </span>
                  )}
                  {emailAvailable === false && (
                    <span className="micro text-danger flex-align-center-gap-xs mt-neg-xs">
                      <AlertCircle size={12} /> {isHindi ? 'ईमेल पहले से मौजूद है' : 'Email already exists'}
                    </span>
                  )}
                </div>

                {/* First Name (first_name) */}
                <Input
                  id="first_name"
                  name="first_name"
                  label={isHindi ? 'पहला नाम' : 'First Name'}
                  placeholder="e.g. Ramesh"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />

                {/* Last Name (last_name) */}
                <Input
                  id="last_name"
                  name="last_name"
                  label={isHindi ? 'अंतिम नाम' : 'Last Name'}
                  placeholder="e.g. Sharma"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />

                {/* Website (url) */}
                <div className="col-span-2">
                  <Input
                    id="url"
                    name="url"
                    type="url"
                    label={isHindi ? 'वेबसाइट' : 'Website'}
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    // icon={Globe}
                  />
                </div>
              </div>

              {/* Password (pass1 & pass2) */}
              <div className="border-top-divider">
                <div className="form-grid-2 align-items-start">
                  {/* Left Column: Password */}
                  <div>
                    <div className="flex-between-center mb-xs min-h-30">
                      <label htmlFor="pass1" className="form-label">
                        {isHindi ? 'पासवर्ड' : 'Password'} <span className="req-star text-danger">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={generatePassword}
                        className="wp-generate-pw wp-generate-pw-btn"
                      >
                        <RefreshCw size={12} />
                        <span>{isHindi ? 'पासवर्ड जनरेट करें' : 'Generate password'}</span>
                      </button>
                    </div>

                    <div className="pos-relative-w-full">
                      <input
                        id="pass1"
                        name="pass1"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={isHindi ? 'पासवर्ड दर्ज करें' : 'Enter password'}
                        value={pass1}
                        onChange={(e) => setPass1(e.target.value)}
                        autoComplete="new-password"
                        spellCheck="false"
                        required
                        className={`form-control pr-pw ${errors.pass1 ? 'form-control' : 'form-control'} ${showPassword ? 'font-mono' : ''}`}
                      />
                      <div className="pw-action-buttons-group">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          title={showPassword ? (isHindi ? 'पासवर्ड छिपाएं' : 'Hide password') : (isHindi ? 'पासवर्ड दिखाएं' : 'Show password')}
                          className="pw-icon-btn"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={copyPasswordToClipboard}
                          title={isHindi ? 'क्लिपबोर्ड पर पासवर्ड कॉपी करें' : 'Copy password to clipboard'}
                          disabled={!pass1}
                          className={`pw-icon-btn ${copied ? 'text-success' : 'text-slate-500'} ${pass1 ? 'cursor-pointer' : 'cursor-disabled'}`}
                        >
                          {copied ? <Check size={15} /> : <Copy size={15} />}
                        </button>
                      </div>
                    </div>
                    {errors.pass1 && (
                      <p className="err form-err-msg" role="alert">
                        ⚠ {errors.pass1}
                      </p>
                    )}
                  </div>

                  {/* Right Column: Repeat Password */}
                  <div>
                    <div className="flex-align-center mb-xs min-h-30">
                      <label htmlFor="pass2" className="form-label">
                        {isHindi ? 'पासवर्ड दोहराएं' : 'Repeat Password'} <span className="description font-regular text-muted fs-sm">({isHindi ? 'आवश्यक' : 'required'})</span>
                      </label>
                    </div>

                    <div className="w-full">
                      <input
                        id="pass2"
                        name="pass2"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={isHindi ? 'पासवर्ड दोबारा टाइप करें' : 'Type the password again'}
                        value={pass2}
                        onChange={(e) => setPass2(e.target.value)}
                        autoComplete="new-password"
                        spellCheck="false"
                        className={`form-control ${errors.pass2 ? 'form-control' : 'form-control'} ${showPassword ? 'font-mono' : ''}`}
                      />
                      <p className="micro muted mt-xs" id="pass2-desc">
                        {isHindi ? 'पासवर्ड दोबारा टाइप करें।' : 'Type the password again.'}
                      </p>
                      {errors.pass2 && (
                        <p className="err form-err-msg" role="alert">
                          ⚠ {errors.pass2}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Password Strength Result */}
                {pass1 && (
                  <div
                    id="pass-strength-result"
                    className="pw-strength-container"
                  >
                    <div className="between mb-xs">
                      <span className="small font-semibold">{isHindi ? 'पासवर्ड मजबूती:' : 'Password Strength:'}</span>
                      <span className={`small font-bold pw-text-score-${score}`}>
                        {currentStrength.label}
                      </span>
                    </div>
                    <div className="pw-strength-track">
                      <div className={`pw-strength-fill pw-bar-score-${score}`} />
                    </div>
                  </div>
                )}

                {/* Weak Password Confirmation Checkbox (pw_weak) */}
                {isPasswordWeak && (
                  <div className="pw-weak-warning-box">
                    <label className="checkbox-label row align-center gap-1 small pointer font-semibold text-warning-dark">
                      <input
                        type="checkbox"
                        name="pw_weak"
                        className="pw-checkbox"
                        checked={pwWeak}
                        onChange={(e) => setPwWeak(e.target.checked)}
                      />
                      <span>{isHindi ? 'कमज़ोर पासवर्ड के उपयोग की पुष्टि करें' : 'Confirm use of weak password'}</span>
                    </label>
                    {errors.pwWeak && (
                      <p className="err pw-weak-err" role="alert">
                        ⚠ {errors.pwWeak}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Send User Notification (send_user_notification) */}
              <div className="border-top-divider">
                <div className="notif-optin-box">
                  <label className="checkbox-label row align-center gap-1 pointer font-semibold text-success-dark">
                    <input
                      type="checkbox"
                      id="send_user_notification"
                      name="send_user_notification"
                      value="1"
                      checked={sendUserNotification}
                      onChange={(e) => setSendUserNotification(e.target.checked)}
                    />
                    <span>{isHindi ? 'नए उपयोगकर्ता को उनके खाते के बारे में ईमेल भेजें' : 'Send the new user an email about their account'}</span>
                  </label>
                  <p className="micro muted notif-optin-desc">
                    {isHindi ? 'उपयोगकर्ता के पंजीकृत ईमेल पते पर क्रेडेंशियल और लॉगिन निर्देश भेजता है।' : "Dispatches credentials and login instructions to the user's registered email address."}
                  </p>
                </div>
              </div>

              {/* Role (role) */}
              <div className="border-top-divider">
                <label className="form-label" htmlFor="role">
                  {isHindi ? 'भूमिका (Role)' : 'Role'} <span className="req-star text-danger">*</span>
                </label>
                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={(e) => handlePrimaryRoleChange(e.target.value)}
                  className="form-control"
                >
                  {WP_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <p className="micro muted mt-xs">
                  {isHindi ? 'इस उपयोगकर्ता की प्राथमिक क्षमताएं और स्टोरफ्रंट पहुंच निर्धारित करता है।' : 'Determines the primary capabilities and storefront access of this user.'}
                </p>
              </div>
            </div>

            {/* =========================================================
                ORGANISATION (only for OEM / Depot / URC / Dealer roles)
                ========================================================= */}
            {orgRole && (
              <div className="form-section-card">
                <div className="form-section-header">
                  <Layers size={18} className="text-brand" />
                  <h3 className="form-section-title">
                    {orgRole === 'OEM'
                      ? (isHindi ? 'OEM विवरण' : 'OEM Details')
                      : orgRole === 'DEPOT_OFFICIAL'
                        ? (isHindi ? 'डिपो विवरण' : 'Depot Details')
                        : orgRole === 'URC'
                          ? (isHindi ? 'यूआरसी विवरण' : 'URC Details')
                          : (isHindi ? 'डीलर विवरण' : 'Dealer Details')}
                  </h3>
                </div>
                <p className="micro muted mb-3">
                  {isHindi
                    ? 'इस भूमिका के लिए संगठन और लॉगिन उपयोगकर्ता एक साथ बनाए जाएंगे।'
                    : 'Both the organisation record and its login user account will be created together for this role.'}
                </p>

                <div className="grid-3-col gap-3 mb-3">
                  <div>
                    <label className="form-label required">{isHindi ? 'नाम' : 'Name'}</label>
                    <input className="form-control" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. Kanpur Depot" />
                  </div>
                  <div>
                    <label className="form-label required">{isHindi ? 'कोड' : 'Code'}</label>
                    <input
                      className="form-control font-mono"
                      value={orgCode}
                      onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                      placeholder="e.g. DEP-KNP-001"
                    />
                  </div>
                  <div>
                    <label className="form-label">{isHindi ? 'फ़ोन' : 'Phone'}</label>
                    <input className="form-control" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} placeholder={isHindi ? '10 अंकों का मोबाइल' : '10 digit mobile'} maxLength={10} />
                  </div>
                  <div>
                    <label className="form-label">{isHindi ? 'शहर' : 'City'}</label>
                    <input className="form-control" value={orgCity} onChange={(e) => setOrgCity(e.target.value)} />
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">{isHindi ? 'पता' : 'Address'}</label>
                    <input className="form-control" value={orgAddress} onChange={(e) => setOrgAddress(e.target.value)} />
                  </div>
                </div>

                <OrgLinkFields role={orgRole} value={orgLink} onChange={setOrgLink} disabled={loading} />
              </div>
            )}

            {/* =========================================================
                SECTION 2: USER ADD (ACF - created_by_admin)
                ========================================================= */}
            <div className="form-section-card">
              <div className="form-section-header">
                <ShieldCheck size={18} className="text-brand" />
                <h3 className="form-section-title">{isHindi ? 'उपयोगकर्ता जोड़ विवरण' : 'User Add'}</h3>
              </div>
              <div className="acf-field acf-field-radio">
                <label className="form-label">
                  {isHindi ? 'एडमिन द्वारा निर्मित' : 'Created by Admin'} <span className="req-star">*</span>
                </label>
                <div className="row align-center gap-2 mt-xs">
                  <label className="radio-label row align-center gap-1 pointer small">
                    <input
                      type="radio"
                      id="acf-field_60542fd29e0f1-yes"
                      name="acf[field_60542fd29e0f1]"
                      value="Yes"
                      checked={createdByAdmin === 'Yes'}
                      onChange={() => setCreatedByAdmin('Yes')}
                    />
                    <span>{isHindi ? 'हाँ' : 'Yes'}</span>
                  </label>
                  <label className="radio-label row align-center gap-1 pointer small">
                    <input
                      type="radio"
                      id="acf-field_60542fd29e0f1-no"
                      name="acf[field_60542fd29e0f1]"
                      value="No"
                      checked={createdByAdmin === 'No'}
                      onChange={() => setCreatedByAdmin('No')}
                    />
                    <span>{isHindi ? 'नहीं' : 'No'}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* =========================================================
                SECTION 3: USER DATA (ACF Fields)
                ========================================================= */}
            <div className="form-section-card">
              <div className="form-section-header">
                <FileText size={18} className="text-brand" />
                <h3 className="form-section-title">{isHindi ? 'उपयोगकर्ता डेटा' : 'User Data'}</h3>
              </div>

              <div className="form-grid-2">
                {/* Default Password changed (firsttimepasschange) */}
                <div>
                  <Input
                    id="acf-field_5fca4363d6bee"
                    name="acf[field_5fca4363d6bee]"
                    label={isHindi ? 'डिफ़ॉल्ट पासवर्ड बदला गया' : 'Default Password changed'}
                    placeholder={isHindi ? 'जैसे: हाँ / नहीं' : 'e.g. Yes / No'}
                    value={defaultPasswordChanged}
                    onChange={(e) => setDefaultPasswordChanged(e.target.value)}
                    helperText={isHindi ? 'ट्रैक करता है कि डिफ़ॉल्ट पासवर्ड बदला गया था या नहीं।' : 'Tracks whether default password was modified.'}
                  />
                </div>

                {/* Status Change Count (status_change_count) */}
                <div>
                  <Input
                    id="acf-field_5fdb2ed038cb3"
                    name="acf[field_5fdb2ed038cb3]"
                    label={isHindi ? 'स्थिति परिवर्तन संख्या' : 'Status Change Count'}
                    type="text"
                    value={statusChangeCount}
                    onChange={(e) => setStatusChangeCount(e.target.value)}
                    helperText={isHindi ? 'जब स्थिति अस्वीकृत (denied) में बदलती है तो स्थिति गणना बढ़ती है।' : 'Status count increments when status is changed to denied.'}
                  />
                </div>

                {/* User Edited Count (user_edited_count) */}
                <div className="col-span-2">
                  <Input
                    id="acf-field_5ff445d166fc7"
                    name="acf[field_5ff445d166fc7]"
                    type="number"
                    step="any"
                    label={isHindi ? 'उपयोगकर्ता संपादन संख्या' : 'User Edited Count'}
                    value={userEditedCount}
                    onChange={(e) => setUserEditedCount(e.target.value)}
                    helperText={isHindi ? 'निर्धारित सीमा से अधिक प्रोफ़ाइल संपादन रोकने के लिए उपयोगकर्ता संपादन गणना ट्रैक की जाती है।' : 'Tracks the number of times this user profile has been updated against portal limits.'}
                  />
                </div>

                {/* Date of last demand of 4 wheeler (last_purchase_4_wheeler) */}
                <div>
                  <label className="form-label" htmlFor="acf-field_5fdc59cbbd5ea">
                    {isHindi ? '4-पहिया वाहन की अंतिम मांग की तिथि' : 'Date of last demand of 4 wheeler'}
                  </label>
                  <input
                    type="date"
                    id="acf-field_5fdc59cbbd5ea"
                    name="acf[field_5fdc59cbbd5ea]"
                    className="form-control"
                    value={lastPurchase4Wheeler}
                    onChange={(e) => setLastPurchase4Wheeler(e.target.value)}
                  />
                  <span className="micro muted">{isHindi ? 'तिथि प्रारूप: dd-mm-yy' : 'Date format: dd-mm-yy'}</span>
                </div>

                {/* Date of last demand of 2 wheeler (last_purchase_2_wheeler) */}
                <div>
                  <label className="form-label" htmlFor="acf-field_5fdc5a06bd5eb">
                    {isHindi ? '2-पहिया वाहन की अंतिम मांग की तिथि' : 'Date of last demand of 2 wheeler'}
                  </label>
                  <input
                    type="date"
                    id="acf-field_5fdc5a06bd5eb"
                    name="acf[field_5fdc5a06bd5eb]"
                    className="form-control"
                    value={lastPurchase2Wheeler}
                    onChange={(e) => setLastPurchase2Wheeler(e.target.value)}
                  />
                  <span className="micro muted">{isHindi ? 'तिथि प्रारूप: dd-mm-yy' : 'Date format: dd-mm-yy'}</span>
                </div>

                {/* Mobile Verified (mobile_verified) */}
                <div className="col-span-2">
                  <label className="checkbox-label row align-center gap-1 small pointer">
                    <input
                      type="checkbox"
                      id="acf-field_600e9af981bb1"
                      name="acf[field_600e9af981bb1]"
                      value="1"
                      checked={mobileVerified}
                      onChange={(e) => setMobileVerified(e.target.checked)}
                    />
                    <span><strong>{isHindi ? 'मोबाइल सत्यापित' : 'Mobile Verified'}</strong></span>
                  </label>
                </div>

                {/* Feedback Comment (feedback_comment) */}
                <div className="col-span-2">
                  <label className="form-label" htmlFor="acf-field_656576d33136e">
                    {isHindi ? 'प्रतिक्रिया टिप्पणी' : 'Feedback Comment'}
                  </label>
                  <textarea
                    id="acf-field_656576d33136e"
                    name="acf[field_656576d33136e]"
                    rows={3}
                    className="form-control"
                    placeholder={isHindi ? 'उपयोगकर्ता प्रतिक्रिया टिप्पणी' : 'User feedback comment'}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                  />
                </div>

                {/* Reason of Denial (denyreason) */}
                <div className="col-span-2">
                  <label className="form-label" htmlFor="acf-field_5fd9e1fc632c5">
                    {isHindi ? 'अस्वीकृति का कारण' : 'Reason of Denial'}
                  </label>
                  <textarea
                    id="acf-field_5fd9e1fc632c5"
                    name="acf[field_5fd9e1fc632c5]"
                    rows={8}
                    className="form-control"
                    placeholder={isHindi ? 'यदि आवेदन/पहुंच अस्वीकृत है तो अस्वीकृति का कारण दर्ज करें' : 'Enter reason of denial if application/access is rejected'}
                    value={denyReason}
                    onChange={(e) => setDenyReason(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* =========================================================
                SECTION 4: OTHER ROLES (User Role Editor - URE)
                ========================================================= */}
            <div className="form-section-card">
              <div className="form-section-header">
                <Layers size={18} className="text-brand" />
                <h3 className="form-section-title">{isHindi ? 'अन्य भूमिकाएं (उपयोगकर्ता भूमिका संपादक)' : 'Other Roles (User Role Editor)'}</h3>
              </div>

              <div>
                <label className="form-label" htmlFor="ure_select_other_roles">
                  {isHindi ? 'अन्य भूमिकाएं' : 'Other Roles'}
                </label>
                <p className="micro muted mb-sm">
                  {isHindi ? (
                    <>एकाधिक भूमिकाएं चुनने/हटाने के लिए <kbd className="kbd-shortcut">Ctrl</kbd> (Windows) या <kbd className="kbd-shortcut">Cmd</kbd> (Mac) दबाए रखें।</>
                  ) : (
                    <>Hold <kbd className="kbd-shortcut">Ctrl</kbd> (Windows) or <kbd className="kbd-shortcut">Cmd</kbd> (Mac) to select/deselect multiple roles.</>
                  )}
                </p>

                <select
                  multiple
                  id="ure_select_other_roles"
                  name="ure_select_other_roles"
                  value={otherRoles}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, (option) => option.value);
                    setOtherRoles(selected.filter((r) => r !== role));
                  }}
                  className="form-control multiselect-roles-box"
                >
                  {WP_ROLES.map((r) => (
                    <option key={r.value} value={r.value} disabled={r.value === role}>
                      {r.label} {r.value === role ? (isHindi ? '(प्राथमिक भूमिका)' : '(Primary Role)') : ''}
                    </option>
                  ))}
                </select>
                <input type="hidden" name="ure_other_roles" id="ure_other_roles" value={otherRoles.join(',')} />
                <span id="ure_other_roles_list" className="d-none">{otherRoles.join(', ')}</span>

                {/* Selected Roles Badges */}
                <div className="mt-md">
                  <div className="between mb-xs">
                    <span className="small font-semibold">{isHindi ? `सक्रिय द्वितीयक भूमिकाएं (${otherRoles.length}):` : `Active Secondary Roles (${otherRoles.length}):`}</span>
                    {otherRoles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOtherRoles([])}
                        className="micro text-danger pointer btn-plain"
                      >
                        {isHindi ? 'सभी द्वितीयक भूमिकाएं हटाएं' : 'Clear All Secondary Roles'}
                      </button>
                    )}
                  </div>
                  <div className="row wrap gap-1">
                    {otherRoles.length === 0 ? (
                      <span className="micro muted italic">{isHindi ? 'कोई द्वितीयक भूमिका चयनित नहीं। ऊपर दिए गए बॉक्स से चुनने के लिए क्लिक करें या Ctrl दबाए रखें।' : 'No secondary roles selected. Click or hold Ctrl to select from the box above.'}</span>
                    ) : (
                      otherRoles.map((rVal) => {
                        const rObj = WP_ROLES.find((m) => m.value === rVal);
                        return (
                          <span
                            key={rVal}
                            className="badge row align-center gap-1 role-pill-badge"
                          >
                            <span>{rObj ? rObj.label : rVal}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveOtherRole(rVal)}
                              className="btn-icon-close"
                              title={isHindi ? 'भूमिका हटाएं' : 'Remove role'}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* =========================================================
              SIDEBAR: SUBMISSION & AUDIT INFO
              ========================================================= */}
          <div className="admin-sidebar-sticky">
            
            {/* Quick Action Box */}
            <div className="form-section-card bg-slate-subtle border-slate-300">
              <h4 className="publish-card-title">{isHindi ? 'उपयोगकर्ता प्रकाशित करें' : 'Publish User'}</h4>
              <p className="micro muted mb-md">
                {isHindi ? 'सभी उपयोगकर्ता मेटाडेटा और ऑडिट रिकॉर्ड मास्टर रजिस्ट्री में स्थायी रूप से संग्रहीत किए जाएंगे।' : 'All user meta and audit records will be stored permanently in the master registry.'}
              </p>
              
              <Button
                type="submit"
                id="createusersub"
                name="createuser"
                loading={loading}
                icon={CheckCircle2}
                className="w-full mb-sm"
              >
                {isHindi ? 'नया उपयोगकर्ता जोड़ें' : 'Add New User'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => navigate('/admin/users')}
                disabled={loading}
              >
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
            </div>

            {/* User Meta Summary */}
            <div className="form-section-card">
              <h4 className="checklist-card-title">{isHindi ? 'फ़ॉर्म मेटा जांचसूची' : 'Form Meta Checklist'}</h4>
              <div className="checklist-meta-list">
                <div className="between">
                  <span>{isHindi ? 'उपयोगकर्ता नाम:' : 'Username:'}</span>
                  <strong>{userLogin || '—'}</strong>
                </div>
                <div className="between">
                  <span>{isHindi ? 'ईमेल:' : 'Email:'}</span>
                  <span className="truncate max-w-160">{email || '—'}</span>
                </div>
                <div className="between">
                  <span>{isHindi ? 'प्राथमिक भूमिका:' : 'Primary Role:'}</span>
                  <span className="badge badge-primary-subtle">
                    {WP_ROLES.find((r) => r.value === role)?.label || role}
                  </span>
                </div>
                <div className="between">
                  <span>{isHindi ? 'द्वितीयक भूमिकाएं:' : 'Secondary Roles:'}</span>
                  <span>{isHindi ? `${otherRoles.length} आवंटित` : `${otherRoles.length} assigned`}</span>
                </div>
                <div className="between">
                  <span>{isHindi ? 'ईमेल सूचना:' : 'Email Notification:'}</span>
                  <span className={`fw-semibold ${sendUserNotification ? 'text-success' : 'text-slate-500'}`}>
                    {sendUserNotification ? (isHindi ? 'हाँ' : 'Yes') : (isHindi ? 'नहीं' : 'No')}
                  </span>
                </div>
                <div className="between">
                  <span>{isHindi ? 'एडमिन द्वारा निर्मित:' : 'Created by Admin:'}</span>
                  <strong>{createdByAdmin === 'Yes' ? (isHindi ? 'हाँ' : 'Yes') : (isHindi ? 'नहीं' : 'No')}</strong>
                </div>
              </div>
            </div>

          </div>
        </div>
      </form>
    </div>
  );
}
