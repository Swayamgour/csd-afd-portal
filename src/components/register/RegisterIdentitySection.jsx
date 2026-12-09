import React from "react";
import { IdCard, Eye, EyeOff } from "lucide-react";
import { Field, Section } from "./RegisterField.jsx";
import { useTranslation } from "../../i18n/index.js";

export function RegisterIdentitySection({
  f,
  shown,
  upper,
  noPaste,
  checkSingleDuplicate,
  showPan,
  setShowPan,
  showPanC,
  setShowPanC,
}) {
  const { isHindi } = useTranslation();
  return (
    <Section n="3" title={isHindi ? "पहचान विवरण" : "Identity"}>
      <div className="reg-grid">
        <Field id="pan" label={isHindi ? "पैन नंबर (PAN)" : "PAN number"} req err={shown("pan")}>
          <div className="fld has-eye">
            <IdCard size={18} aria-hidden />
            <input
              id="pan"
              type={showPan ? "text" : "password"}
              autoComplete="off"
              maxLength={10}
              value={f.pan}
              onChange={upper("pan")}
              onBlur={() => checkSingleDuplicate("pan", f.pan)}
              aria-invalid={!!shown("pan")}
            />
            <button
              type="button"
              className="eye"
              aria-label={showPan ? (isHindi ? "पैन नंबर छिपाएं" : "Hide PAN number") : (isHindi ? "पैन नंबर दिखाएं" : "Show PAN number")}
              onClick={() => setShowPan(!showPan)}
            >
              {showPan ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        <Field
          id="panC"
          label={isHindi ? "पैन नंबर की पुष्टि करें" : "Confirm PAN number"}
          err={shown("panC")}
          hint={isHindi ? "(कॉपी-पेस्ट की अनुमति नहीं है)" : "( Copy paste is not allowed )"}
        >
          <div className="fld has-eye">
            <IdCard size={18} aria-hidden />
            <input
              id="panC"
              type={showPanC ? "text" : "password"}
              maxLength={10}
              autoComplete="off"
              value={f.panC}
              onChange={upper("panC")}
              onPaste={noPaste}
              onDrop={noPaste}
              aria-invalid={!!shown("panC")}
            />
            <button
              type="button"
              className="eye"
              aria-label={
                showPanC ? (isHindi ? "पुनः दर्ज पैन छिपाएं" : "Hide Confirm PAN number") : (isHindi ? "पुनः दर्ज पैन दिखाएं" : "Show Confirm PAN number")
              }
              onClick={() => setShowPanC(!showPanC)}
            >
              {showPanC ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
      </div>
    </Section>
  );
}

export default RegisterIdentitySection;
