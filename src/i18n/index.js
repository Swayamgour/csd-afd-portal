import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { common } from './locales/common.js';
import { publicLocale } from './locales/public.js';
import { authLocale } from './locales/auth.js';
import { checkoutLocale } from './locales/checkout.js';
import { beneficiaryLocale } from './locales/beneficiary.js';
import { portalsLocale } from './locales/portals.js';

export const LANG_STORAGE_KEY = 'csd_lang';
export const SUPPORTED_LANGS = ['en', 'hi'];

const DICTS = {
  en: {
    common: common.en,
    public: publicLocale.en,
    auth: authLocale.en,
    checkout: checkoutLocale.en,
    beneficiary: beneficiaryLocale.en,
    portals: portalsLocale.en,
  },
  hi: {
    common: common.hi,
    public: publicLocale.hi,
    auth: authLocale.hi,
    checkout: checkoutLocale.hi,
    beneficiary: beneficiaryLocale.hi,
    portals: portalsLocale.hi,
  },
};

function readInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    /* ignore storage failures */
  }
  return 'en';
}

function getByPath(obj, key) {
  if (!obj || !key) return undefined;
  const parts = String(key).split('.');
  let cur = obj;
  for (let i = 0; i < parts.length; i += 1) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

function interpolate(str, vars) {
  if (typeof str !== 'string' || !vars) return str;
  return str.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''));
}

let activeLang = readInitialLang();

export function getCurrentLang() {
  return activeLang;
}

export function getLocaleCode(lang = activeLang) {
  return lang === 'hi' ? 'hi-IN' : 'en-IN';
}

/**
 * Translate a key outside React components (e.g. utils/demandStatus, formatters, roles).
 * Automatically falls back to English if the Hindi key is missing.
 */
export function tStatic(key, vars, lang = activeLang) {
  const normalized = lang === 'hi' ? 'hi' : 'en';
  const val = getByPath(DICTS[normalized], key) ?? getByPath(DICTS.en, key);
  if (typeof val === 'string') return interpolate(val, vars);
  if (val !== undefined) return val;
  return key;
}

/**
 * Unwrap multilingual API objects like { en: '...', hi: '...' } or plain strings.
 */
export function tField(value, lang = activeLang) {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  const normalized = lang === 'hi' ? 'hi' : 'en';
  const picked = value[normalized] || value.en || value.hi || Object.values(value).find((v) => typeof v === 'string' && v.trim());
  return picked ? String(picked) : '';
}

export function formatDateLocale(dateStr, includeTime = false, lang = activeLang) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    const options = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    };
    return d.toLocaleDateString(getLocaleCode(lang), options);
  } catch {
    return String(dateStr);
  }
}

const LanguageContext = createContext({
  lang: 'en',
  isHindi: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (k, v) => tStatic(k, v),
  tField: (v) => tField(v),
  locale: 'en-IN',
});

function applyDocumentLang(lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-lang', lang);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitialLang);

  useEffect(() => {
    activeLang = lang;
    applyDocumentLang(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next) => {
    setLangState(next === 'hi' ? 'hi' : 'en');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'hi' ? 'en' : 'hi'));
  }, []);

  const t = useCallback((key, vars) => tStatic(key, vars, lang), [lang]);
  const unwrapField = useCallback((value) => tField(value, lang), [lang]);

  const value = useMemo(
    () => ({
      lang,
      isHindi: lang === 'hi',
      setLang,
      toggleLang,
      t,
      tField: unwrapField,
      locale: getLocaleCode(lang),
    }),
    [lang, setLang, toggleLang, t, unwrapField]
  );

  return React.createElement(LanguageContext.Provider, { value }, children);
}

export function useTranslation() {
  return useContext(LanguageContext);
}
