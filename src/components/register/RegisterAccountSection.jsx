import React from "react";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Field, Section } from "./RegisterField.jsx";
import { useTranslation } from "../../i18n/index.js";

export function RegisterAccountSection({
  f,
  shown,
  set,
  checkSingleDuplicate,
  touched,
  showPw,
  setShowPw,
  showPwC,
  setShowPwC,
  pwStrength,
  PW_RULES,
}) {
  const { isHindi } = useTranslation();
  return (
    <Section n="4" title={isHindi ? "खाता विवरण" : "Account details"}>
      <Field
        id="username"
        label={isHindi ? "यूज़रनेम" : "Username"}
        req
        err={shown("username")}
        hint={isHindi ? "कृपया यूज़रनेम में विशेष वर्णों (special characters) का उपयोग न करें" : "Please do not use special characters in User Name"}
      >
        <div className="fld">
          <User size={18} aria-hidden />
          <input
            id="username"
            autoComplete="username"
            value={f.username}
            onChange={set("username")}
            onBlur={() => checkSingleDuplicate("username", f.username)}
            aria-invalid={!!shown("username")}
          />
        </div>
      </Field>

      <div className="reg-grid">
        <Field
          id="email"
          label={isHindi ? "ईमेल" : "Email"}
          req
          err={shown("email")}
          hint={isHindi ? "सबमिट करने पर इस ईमेल पर 6-अंकीय OTP भेजा जाएगा।" : "A 6-digit OTP will be sent to this email via EmailJS upon submission."}
        >
          <div className="fld">
            <Mail size={18} aria-hidden />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={f.email}
              onChange={set("email")}
              onBlur={() => checkSingleDuplicate("email", f.email)}
              aria-invalid={!!shown("email")}
            />
          </div>
        </Field>

        <Field id="mobile" label={isHindi ? "मोबाइल नंबर" : "Mobile number"} req err={shown("mobile")}>
          <div className="fld">
            <Phone size={18} aria-hidden />
            <input
              id="mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder={isHindi ? "10 अंकों का मोबाइल नंबर" : "10-digit mobile number"}
              value={f.mobile}
              onChange={set("mobile")}
              onBlur={() => checkSingleDuplicate("mobile", f.mobile)}
              aria-invalid={!!shown("mobile")}
            />
          </div>
        </Field>
      </div>

      <div className="reg-grid">
        <Field id="pw" label={isHindi ? "पासवर्ड" : "Password"} req err={shown("pw")}>
          <div className="fld has-eye">
            <Lock size={18} aria-hidden />
            <input
              id="pw"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              value={f.pw}
              onChange={set("pw")}
              aria-invalid={!!shown("pw")}
              className={
 pwStrength?.label === "Strong" ? "input-valid-strong" : ""
 }
            />
            <button
              type="button"
              className="eye"
              aria-label={showPw ? (isHindi ? "पासवर्ड छिपाएं" : "Hide password") : (isHindi ? "पासवर्ड दिखाएं" : "Show password")}
              onClick={() => setShowPw(!showPw)}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {(f.pw || touched?.pw) && (
            <>
              <div className="pw-meter" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={
 i < (PW_RULES || []).filter((r) => r.test(f.pw)).length
 ? `on ${pwStrength?.className || ""}`
 : ""
 }
                  />
                ))}
              </div>
              <ul className="pw-rules" aria-label={isHindi ? "पासवर्ड आवश्यकताएँ" : "Password requirements"}>
                {(PW_RULES || []).map((r) => {
                  const ok = r.test(f.pw);
                  return (
                    <li key={r.key} className={ok ? "ok" : "bad"}>
                      {ok ? (
                        <CheckCircle2 size={14} aria-hidden />
                      ) : (
                        <AlertCircle size={14} aria-hidden />
                      )}{" "}
                      {isHindi && r.labelHi ? r.labelHi : r.label}
                    </li>
                  );
                })}
              </ul>
              {pwStrength && (
                <div className={`pw-strength-badge ${pwStrength.className}`}>
                  {isHindi ? (pwStrength.label === "Strong" ? "मजबूत" : pwStrength.label === "Medium" ? "मध्यम" : "कमज़ोर") : pwStrength.label}
                  {pwStrength.label !== "Strong" &&
                    (isHindi ? " · और मजबूत बनाने के लिए @ # $ ! जोड़ें" : " · add @ # $ ! to make it stronger")}
                </div>
              )}
            </>
          )}
        </Field>
        <Field id="pwC" label={isHindi ? "पासवर्ड की पुष्टि करें" : "Confirm password"} req err={shown("pwC")}>
          <div className="fld has-eye">
            <Lock size={18} aria-hidden />
            <input
              id="pwC"
              type={showPwC ? "text" : "password"}
              autoComplete="new-password"
              value={f.pwC}
              onChange={set("pwC")}
              aria-invalid={!!shown("pwC")}
              className={f.pwC && f.pwC === f.pw ? "input-valid-strong" : ""}
            />
            <button
              type="button"
              className="eye"
              aria-label={showPwC ? (isHindi ? "पासवर्ड छिपाएं" : "Hide password") : (isHindi ? "पासवर्ड दिखाएं" : "Show password")}
              onClick={() => setShowPwC(!showPwC)}
            >
              {showPwC ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
      </div>
    </Section>
  );
}

export default RegisterAccountSection;
