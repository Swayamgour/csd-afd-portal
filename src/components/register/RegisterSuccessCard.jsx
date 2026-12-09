import React from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ShieldCheck, Clock } from "lucide-react";
import { useTranslation } from "../../i18n/index.js";

export function RegisterSuccessCard({ registeredUser, f }) {
  const { isHindi } = useTranslation();
  return (
    <div className="panel logincard authcard reg-success-card">
      <div className="reg-success-icon-wrap">
        <CheckCircle2 size={40} />
      </div>

      <h1 className="reg-success-title">{isHindi ? "पंजीकरण सफल रहा!" : "Registration Successful!"}</h1>

      <div className="reg-success-badge">
        <ShieldCheck size={16} /> {isHindi ? "OTP के माध्यम से ईमेल सत्यापित" : "Email Verified via OTP"}
      </div>

      {/* Pending Status Alert Banner */}
      <div className="reg-pending-alert">
        <div className="row align-center gap-1 mb-1">
          <Clock size={20} color="var(--color-warning)" />
          <strong className="reg-pending-title">
            {isHindi ? "खाता स्थिति: सीएस निदेशक अनुमोदन लंबित" : "Account Status: PENDING CS DIRECTOR APPROVAL"}
          </strong>
        </div>
        <p className="reg-pending-desc">
          {isHindi ? (
            <>आपका खाता पंजीकृत हो गया है और आपका आधिकारिक ईमेल सत्यापित हो गया है। आप उत्पाद देखने और कैटलॉग खोजने के लिए लॉगिन कर सकते हैं। हालांकि, <strong>मांग सृजन</strong> की सुविधा सीएस निदेशक द्वारा खाता स्वीकृत होने के बाद उपलब्ध होगी।</>
          ) : (
            <>Your account has been registered and your official email has been verified. You can log in to view products and search the catalog. However, <strong>Demand Generation</strong> will be available after your account is approved by the CS Director.</>
          )}
        </p>
      </div>

      {/* Beneficiary Details Summary Card */}
      <div className="reg-summary-card">
        <div className="reg-summary-row">
          <span className="reg-summary-label">{isHindi ? "लाभार्थी का नाम:" : "Beneficiary Name:"}</span>
          <strong className="reg-summary-val">
            {registeredUser?.name || f.name}
          </strong>
        </div>
        <div className="reg-summary-row">
          <span className="reg-summary-label">{isHindi ? "यूज़रनेम:" : "Username:"}</span>
          <strong className="reg-summary-val">
            {registeredUser?.username || f.username}
          </strong>
        </div>
        <div className="reg-summary-row">
          <span className="reg-summary-label">{isHindi ? "सत्यापित ईमेल:" : "Verified Email:"}</span>
          <span className="text-green font-bold">{f.email} ✓</span>
        </div>
        <div className="reg-summary-row">
          <span className="reg-summary-label">{isHindi ? "ग्रॉसरी कार्ड आईडी:" : "Grocery Card ID:"}</span>
          <strong className="reg-summary-val">{f.cardId}</strong>
        </div>
      </div>

      <Link
        to="/login"
        className="btn big wide row align-center justify-center text-center"
      >
        {isHindi ? "लाभार्थी लॉगिन पर जाएं" : "Proceed to Beneficiary Login"}
      </Link>
    </div>
  );
}

export default RegisterSuccessCard;
