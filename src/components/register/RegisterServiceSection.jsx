import React from "react";
import { Calendar, IdCard } from "lucide-react";
import { Field, Section } from "./RegisterField.jsx";
import { useTranslation } from "../../i18n/index.js";

export const EMPLOYMENT_OPTIONS = [
  { label: "Servicemen", value: "Servicemen", status: "SERVING", category: "SERVING" },
  { label: "Agniveer", value: "Agniveer", status: "SERVING", category: "SERVING" },
  { label: "ESM", value: "ESM", status: "RETIRED", category: "EX_SERVICEMAN" },
  { label: "Serving Defence Civilians", value: "Serving Defence Civilians", status: "DEFENCE_CIVILIAN", category: "DEFENCE_CIVILIAN" },
  { label: "On Deputation", value: "On Deputation", status: "SERVING", category: "OTHER" },
  { label: "Retired Defence Civilians", value: "Retired Defence Civilians", status: "RETIRED", category: "DEFENCE_CIVILIAN" },
];
export const EMPLOYMENT = EMPLOYMENT_OPTIONS.map((o) => o.label);
export const ORGS = [
  "Army",
  "Air Force",
  "Navy",
  "Assam Rifles",
  "Coast Guard",
  "GREF",
  "Defence Civilians",
  "Other Uniformed Organisations",
];
export const ENTITLEMENT = [
  "Serving - Armed Forces",
  "Retired - Armed Forces",
  "Serving - Defence Civilian",
  "Retired - Defence Civilian",
];
export const PAY_LEVELS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "5A",
  "6",
  "7",
  "8",
  "9",
  "10",
  "10A",
  "10B",
  "11",
  "11A",
  "11B",
  "12",
  "12A",
  "12B",
  "13",
  "13A",
  "13B",
  "14",
  "15",
  "16",
  "17",
  "18",
];

export function RegisterServiceSection({ f, shown, set }) {
  const { isHindi } = useTranslation();
  return (
    <Section n="2" title={isHindi ? "सेवा विवरण" : "Service details"}>
      <div className="reg-grid">
        <Field
          id="employment"
          label={isHindi ? "सेवा स्थिति" : "Employment status"}
          req
          err={shown("employment")}
        >
          <select
            id="employment"
            value={f.employment}
            onChange={set("employment")}
          >
            <option value="">{isHindi ? "चुनें" : "Select"}</option>
            {EMPLOYMENT.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field id="org" label={isHindi ? "संगठन / बल" : "Organization"} req err={shown("org")}>
          <select id="org" value={f.org} onChange={set("org")}>
            <option value="">{isHindi ? "चुनें" : "Select"}</option>
            {ORGS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field id="dob" label={isHindi ? "जन्म तिथि" : "Date of birth"} req err={shown("dob")}>
          <div className="fld">
            <Calendar size={18} aria-hidden />
            <input
              id="dob"
              type="date"
              value={f.dob}
              onChange={set("dob")}
            />
          </div>
        </Field>
        <Field
          id="doe"
          label={isHindi ? "नामांकन / कमीशनिंग तिथि" : "Date of Enrollment/Commissioning"}
          req
          err={shown("doe")}
          hint={isHindi ? "(यह सेवा में शामिल होने की तिथि है — जेसीओ पदोन्नति या डीएससी में शामिल होने की तिथि नहीं।)" : "( It is date of joining service. Not Date of Promotion to JCO. Not Date of Joining DSC/other service. )"}
        >
          <div className="fld">
            <Calendar size={18} aria-hidden />
            <input
              id="doe"
              type="date"
              value={f.doe}
              onChange={set("doe")}
            />
          </div>
        </Field>
        <Field id="dor" label={isHindi ? "सेवानिवृत्ति तिथि" : "Date of retirement"} req err={shown("dor")}>
          <div className="fld">
            <Calendar size={18} aria-hidden />
            <input
              id="dor"
              type="date"
              value={f.dor}
              onChange={set("dor")}
            />
          </div>
        </Field>
        <Field
          id="ent"
          label={isHindi ? "पात्रता श्रेणी* सेवारत और सेवानिवृत्त (सशस्त्र बल / रक्षा नागरिक)" : "Entitlement category* Serving & Retired (Armed Forces/Defence Civilians)"}
          req
          err={shown("entitlement")}
        >
          <select
            id="ent"
            value={f.entitlement}
            onChange={set("entitlement")}
          >
            <option value="">{isHindi ? "चुनें" : "Select"}</option>
            {ENTITLEMENT.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field id="pl" label={isHindi ? "वेतन स्तर (Pay Level)" : "Pay Level"} req err={shown("payLevel")}>
          <select id="pl" value={f.payLevel} onChange={set("payLevel")}>
            <option value="">{isHindi ? "चुनें" : "Select"}</option>
            {PAY_LEVELS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field id="ppo" label={isHindi ? "पीपीओ / डिस्चार्ज संख्या (पूर्व सैनिक)" : "PPO/Discharge No. (Ex. Servicemen)"}>
          <div className="fld">
            <IdCard size={18} aria-hidden />
            <input id="ppo" value={f.ppo} onChange={set("ppo")} />
          </div>
        </Field>
      </div>
    </Section>
  );
}

export default RegisterServiceSection;
