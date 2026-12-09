import React from "react";
import { User, CreditCard, IdCard, Eye, EyeOff } from "lucide-react";
import { Field, Section } from "./RegisterField.jsx";
import { useTranslation } from "../../i18n/index.js";

export function RegisterCardSection({
  f,
  shown,
  set,
  upper,
  checkSingleDuplicate,
  showCardId,
  setShowCardId,
  showChip,
  setShowChip,
}) {
  const { isHindi } = useTranslation();
  return (
    <Section n="1" title={isHindi ? "कार्ड विवरण" : "Card details"}>
      <Field
        id="name"
        label={isHindi ? "ग्रॉसरी कैंटीन कार्ड के सामने मुद्रित नाम" : "Name as printed on front face of grocery canteen card"}
        req
        err={shown("name")}
      >
        <div className="fld">
          <User size={18} aria-hidden />
          <input
            id="name"
            placeholder={isHindi ? "(केवल अक्षर अनुमत हैं)" : "(Only Alphabets allowed)"}
            value={f.name}
            onChange={set("name")}
            aria-invalid={!!shown("name")}
          />
        </div>
      </Field>
      <div className="reg-grid">
        <Field
          id="cardId"
          label={isHindi ? "ग्रॉसरी कार्ड के सामने मुद्रित कार्ड आईडी" : "Card ID printed on front face of the grocery card"}
          req
          err={shown("cardId")}
          hint={isHindi ? "(GA/GB/GC/GE/GM/GR से शुरू होने वाला 19 अंकों का अल्फ़ान्यूमेरिक नंबर, जैसे GA01052027551000J00)" : "( Alphanumeric no. starting with GA/GB/GC/GE/GM/GR like grocery card id GA01052027551000J00. Third last is alphabet not number. )"}
        >
          <div className="fld has-eye">
            <CreditCard size={18} aria-hidden />
            <input
              id="cardId"
              autoComplete="off"
              type={showCardId ? "text" : "password"}
              placeholder={isHindi ? "(19 वर्ण अल्फ़ान्यूमेरिक)" : "(19 digit Alphanumeric)"}
              maxLength={19}
              value={f.cardId}
              onChange={upper("cardId")}
              onBlur={() => checkSingleDuplicate("cardId", f.cardId)}
              aria-invalid={!!shown("cardId")}
            />
            <button
              type="button"
              className="eye"
              aria-label={showCardId ? (isHindi ? "कार्ड आईडी छिपाएं" : "Hide Card ID") : (isHindi ? "कार्ड आईडी दिखाएं" : "Show Card ID")}
              onClick={() => setShowCardId(!showCardId)}
            >
              {showCardId ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
        <Field
          id="chip"
          label={isHindi ? "कैंटीन कार्ड के पीछे या ग्रॉसरी बिल पर मुद्रित चिप नंबर" : "Chip number printed on back of canteen card or printed on the grocery bill"}
          req
          err={shown("chip")}
          hint={isHindi ? "(16 अंकों की संख्या, जैसे 5312120004689336 — ग्रॉसरी कार्ड के पीछे दाईं ओर नीचे या बिल पर)" : "( 16 Digit No. (5312120004689336). Given on reverse of grocery card at bottom right. Also given on grocery bill.)"}
        >
          <div className="fld has-eye">
            <IdCard size={18} aria-hidden />
            <input
              id="chip"
              type={showChip ? "text" : "password"}
              autoComplete="off"
              inputMode="numeric"
              placeholder={isHindi ? "(16 अंकों की संख्या)" : "(16 digit Numeric)"}
              maxLength={16}
              value={f.chip}
              onChange={set("chip")}
              onBlur={() => checkSingleDuplicate("chipNumber", f.chip)}
              aria-invalid={!!shown("chip")}
            />
            <button
              type="button"
              className="eye"
              aria-label={showChip ? (isHindi ? "चिप नंबर छिपाएं" : "Hide Chip number") : (isHindi ? "चिप नंबर दिखाएं" : "Show Chip number")}
              onClick={() => setShowChip(!showChip)}
            >
              {showChip ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>
      </div>
    </Section>
  );
}

export default RegisterCardSection;
