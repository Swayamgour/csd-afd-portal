import React, { useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useGetOrgMetaQuery } from '../../redux/api/orgApi.js';
import Loader from '../../components/common/Loader.jsx';
import { idOf } from '../../utils/ids.js';
import { useTranslation } from '../../i18n/index.js';

/**
 * Shared dropdown block for creating / editing OEM, Depot, URC and Dealer.
 * All values come from the server (GET /org-accounts/meta): states, price zones, OEMs, categories, depots.
 *
 * role  : 'OEM' | 'DEPOT_OFFICIAL' | 'URC' | 'DEALER'
 * value : { state, priceZoneId, depotId, oemId, categoryId }   (see emptyOrgLink)
 *
 * DEALER: OEM -> State -> Depot. Category is inherited from OEM and state from depot automatically.
 */

export const ORG_ROLE_BY_WP = { oem: 'OEM', depot: 'DEPOT_OFFICIAL', urc: 'URC', dealer: 'DEALER' };

export const normState = (s) => String(s || '').trim().replace(/\s+/g, ' ').toUpperCase();

export const emptyOrgLink = () => ({
  state: '',
  priceZoneId: '',
  depotId: '',
  urcIds: [], // depot: multiple URCs
  oemId: '',
  categoryId: '',
});

/** Returns an error message, or '' when the selection is valid. */
export function validateOrgLink(role, v, isHindi = false) {
  if (role === 'OEM') return v.categoryId ? '' : (isHindi ? 'कृपया श्रेणी प्रकार चुनें।' : 'Please select the Category Type.');
  if (role === 'DEPOT_OFFICIAL') return v.state ? '' : (isHindi ? 'कृपया इस डिपो के लिए एक राज्य चुनें।' : 'Please select a State for this depot.');
  if (role === 'URC') return v.depotId ? '' : (isHindi ? 'कृपया मूल डिपो चुनें।' : 'Please select the parent Depot.');
  if (role === 'DEALER') {
    if (!v.oemId) return isHindi ? 'कृपया इस डीलर का OEM चुनें।' : 'Please select the OEM of this dealer.';
    if (!v.depotId) return isHindi ? 'कृपया इस डीलर का डिपो चुनें।' : 'Please select the Depot of this dealer.';
  }
  return '';
}

/** Fields to merge into the POST /org-accounts body. */
export function orgLinkPayload(role, v) {
  if (role === 'OEM') return { categoryId: v.categoryId };
  if (role === 'DEPOT_OFFICIAL') {
    return { state: v.state, urcIds: v.urcIds || [], ...(v.priceZoneId ? { priceZoneId: v.priceZoneId } : {}) };
  }
  if (role === 'URC') return { depotId: v.depotId };
  return { oemId: v.oemId, depotId: v.depotId, ...(v.state ? { state: v.state } : {}) };
}

export default function OrgLinkFields({ role, value, onChange, disabled = false }) {
  const { isHindi } = useTranslation();
  const { data: meta, isLoading, isError, refetch } = useGetOrgMetaQuery();
  const set = (patch) => onChange({ ...value, ...patch });

  const states = meta?.states || [];
  const oems = meta?.oems || [];
  const categories = meta?.categories || [];
  const allDepots = meta?.depots || [];
  const allUrcs = meta?.urcs || [];

  const curState = normState(value.state);

  // every state known to the system + the currently selected one (so an existing value never disappears)
  const stateList = useMemo(() => {
    const set2 = new Set(states.map((s) => s.state));
    allDepots.forEach((d) => d.state && set2.add(normState(d.state)));
    if (curState) set2.add(curState);
    return [...set2].sort();
  }, [states, allDepots, curState]);

  const zones = states.find((s) => s.state === curState)?.priceZones || [];

  const depots = useMemo(
    () => (curState ? allDepots.filter((d) => normState(d.state) === curState) : allDepots),
    [allDepots, curState]
  );

  const urcs = useMemo(
    () => (curState ? allUrcs.filter((u) => !u.state || normState(u.state) === curState) : []),
    [allUrcs, curState]
  );

  const toggle = (key, id) => {
    const cur = value[key] || [];
    set({ [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  };

  // checkbox list used for "URCs of this depot"
  const multiPick = ({ label, key, items, emptyText }) => (
    <div style={{ gridColumn: '1 / -1' }}>
      <label className="form-label required">
        {label} <span className="micro muted">({(value[key] || []).length} {isHindi ? 'चयनित' : 'selected'})</span>
      </label>
      <div className="flex flex-wrap gap-2 p-2 border rounded" style={{ maxHeight: 180, overflowY: 'auto' }}>
        {items.map((it) => {
          const id = idOf(it);
          return (
            <label key={id} className="flex items-center gap-1" style={{ cursor: 'pointer', minWidth: 240 }}>
              <input
                type="checkbox"
                disabled={disabled}
                checked={(value[key] || []).includes(id)}
                onChange={() => toggle(key, id)}
              />
              <span>
                {it.name} ({it.code}){it.city ? ` - ${it.city}` : ''}
              </span>
            </label>
          );
        })}
        {!items.length && <span className="micro muted">{emptyText}</span>}
      </div>
    </div>
  );

  const catName = (id) => categories.find((c) => idOf(c) === String(id))?.name;
  const oemCategoryText = (o) => (o.categoryIds || []).map((c) => catName(idOf(c))).filter(Boolean).join(', ');

  if (isLoading) return <Loader variant="inline" size="sm" label={isHindi ? 'ड्रॉपडाउन डेटा लोड हो रहा है' : 'Loading dropdown data'} />;
  if (isError) {
    return (
      <div className="alert alert-danger">
        {isHindi ? 'ड्रॉपडाउन डेटा लोड नहीं हो सका।' : 'Failed to load dropdown data.'}{' '}
        <button type="button" className="btn out" onClick={refetch}>
          {isHindi ? 'पुनः प्रयास करें' : 'Retry'}
        </button>
      </div>
    );
  }

  const stateSelect = (label, required) => (
    <div>
      <label className={`form-label ${required ? 'required' : ''}`}>{label}</label>
      <select
        className="form-control"
        disabled={disabled}
        value={curState}
        onChange={(e) => set({ state: e.target.value, priceZoneId: '', depotId: '', urcIds: [] })}
      >
        <option value="">{required ? (isHindi ? '-- राज्य चुनें --' : '-- Select State --') : (isHindi ? '-- सभी राज्य --' : '-- All States --')}</option>
        {stateList.map((st) => (
          <option key={st} value={st}>
            {st}
          </option>
        ))}
      </select>
    </div>
  );

  const depotSelect = (label) => (
    <div>
      <label className="form-label required">{label}</label>
      <select
        className="form-control"
        disabled={disabled}
        value={value.depotId}
        onChange={(e) => set({ depotId: e.target.value })}
      >
        <option value="">{isHindi ? '-- डिपो चुनें --' : '-- Select Depot --'}</option>
        {depots.map((d) => (
          <option key={idOf(d)} value={idOf(d)}>
            {d.name} ({d.code}){d.city ? ` - ${d.city}` : ''}
          </option>
        ))}
      </select>
      {!depots.length && <p className="micro muted mt-xs">{isHindi ? 'इस राज्य में कोई सक्रिय डिपो नहीं है।' : 'No active depot in this state.'}</p>}
    </div>
  );

  /* ---------------- OEM ---------------- */
  if (role === 'OEM') {
    return (
      <div>
        <label className="form-label required">{isHindi ? 'श्रेणी प्रकार' : 'Category Type'}</label>
        <select
          className="form-control"
          disabled={disabled}
          value={value.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
        >
          <option value="">{isHindi ? '-- श्रेणी चुनें --' : '-- Select Category --'}</option>
          {categories.map((c) => (
            <option key={idOf(c)} value={idOf(c)}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  /* ---------------- DEPOT ---------------- */
  if (role === 'DEPOT_OFFICIAL') {
    return (
      <div className="grid-3-col gap-3">
        {stateSelect(isHindi ? 'राज्य' : 'State', true)}
        {zones.length > 1 && (
          <div>
            <label className="form-label required">{isHindi ? 'मूल्य क्षेत्र (Price Zone)' : 'Price Zone'}</label>
            <select
              className="form-control"
              disabled={disabled}
              value={value.priceZoneId}
              onChange={(e) => set({ priceZoneId: e.target.value })}
            >
              <option value="">{isHindi ? '-- मूल्य क्षेत्र चुनें --' : '-- Select Price Zone --'}</option>
              {zones.map((z) => (
                <option key={idOf(z)} value={idOf(z)}>
                  {z.name} {z.code ? `(${z.code})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
        {curState && zones.length === 1 && (
          <div>
            <label className="form-label">{isHindi ? 'मूल्य क्षेत्र (Price Zone)' : 'Price Zone'}</label>
            <input className="form-control" disabled value={`${zones[0].name} (${isHindi ? 'स्वचालित' : 'auto'})`} readOnly />
          </div>
        )}
        {curState && zones.length === 0 && (
          <p className="micro" style={{ color: '#b42318', alignSelf: 'end' }}>
            {isHindi
              ? 'इस राज्य के लिए कोई सक्रिय मूल्य क्षेत्र नहीं है। डिपो बनाने से पहले एक मूल्य क्षेत्र बनाएं।'
              : 'No active Price Zone found for this state. Create a price zone before adding a depot.'}
          </p>
        )}
        {curState &&
          multiPick({
            label: isHindi ? 'इस डिपो के अंतर्गत यूआरसी' : 'URCs of this depot',
            key: 'urcIds',
            items: urcs,
            emptyText: isHindi ? 'इस राज्य में अभी कोई सक्रिय यूआरसी नहीं है।' : 'No active URC available in this state.',
          })}
      </div>
    );
  }

  /* ---------------- URC ---------------- */
  if (role === 'URC') {
    return (
      <div className="grid-3-col gap-3">
        {stateSelect(isHindi ? 'राज्य (फ़िल्टर)' : 'State (filter)', false)}
        {depotSelect(isHindi ? 'मूल डिपो' : 'Parent Depot')}
      </div>
    );
  }

  /* ---------------- DEALER ---------------- */
  const selectedOem = oems.find((o) => idOf(o) === value.oemId);
  const autoCategory = selectedOem ? oemCategoryText(selectedOem) : '';
  return (
    <div>
      <div className="grid-3-col gap-3">
        <div>
          <label className="form-label required">OEM</label>
          <select className="form-control" disabled={disabled} value={value.oemId} onChange={(e) => set({ oemId: e.target.value })}>
            <option value="">{isHindi ? '-- OEM चुनें --' : '-- Select OEM --'}</option>
            {oems.map((o) => (
              <option key={idOf(o)} value={idOf(o)}>
                {o.name} {o.code ? `(${o.code})` : ''}
                {oemCategoryText(o) ? ` - ${oemCategoryText(o)}` : ''}
              </option>
            ))}
          </select>
        </div>
        {stateSelect(isHindi ? 'राज्य' : 'State', false)}
        {depotSelect(isHindi ? 'डिपो' : 'Depot')}
      </div>
      {selectedOem && (
        <p className="micro muted mt-xs">
          {isHindi ? 'श्रेणी (OEM से स्वचालित):' : 'Category (inherited from OEM):'}{' '}
          <strong>{autoCategory || (isHindi ? 'इस OEM में कोई श्रेणी निर्धारित नहीं है' : 'No category assigned to this OEM')}</strong>
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* login credentials block (username + password) - create mode only   */
/* value: { username, password, confirmPassword }                      */
/* ------------------------------------------------------------------ */

export const emptyLogin = () => ({ username: '', password: '', confirmPassword: '' });

export function validateLogin(v, isHindi = false) {
  const u = v.username.trim();
  if (u.length < 3) return isHindi ? 'उपयोगकर्ता नाम कम से कम 3 अक्षरों का होना चाहिए।' : 'Username must be at least 3 characters.';
  if (!/^[A-Za-z0-9._-]+$/.test(u)) return isHindi ? 'उपयोगकर्ता नाम में केवल अक्षर, अंक और . _ - ही अनुमत हैं।' : 'Username may only contain letters, digits, and . _ - characters.';
  if (v.password.length < 8) return isHindi ? 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।' : 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(v.password) || !/[a-z]/.test(v.password) || !/\d/.test(v.password)) {
    return isHindi ? 'पासवर्ड में बड़ा अक्षर, छोटा अक्षर और एक अंक होना अनिवार्य है।' : 'Password must include uppercase, lowercase letters, and a digit.';
  }
  if (v.password !== v.confirmPassword) return isHindi ? 'पासवर्ड मेल नहीं खाते।' : 'Passwords do not match.';
  return '';
}

export const orgErrorMessage = (err, fallback = 'Request failed') => {
  const details = (err?.data?.details || []).map((d) => d.message).filter(Boolean).join(', ');
  return [err?.data?.message || err?.message || fallback, details].filter(Boolean).join(': ');
};

export function LoginFields({ value, onChange, disabled = false }) {
  const { isHindi } = useTranslation();
  const [show, setShow] = useState(false);
  const set = (patch) => onChange({ ...value, ...patch });
  const eye = (
    <button
      type="button"
      className="btn ghost"
      onClick={() => setShow(!show)}
      tabIndex={-1}
      aria-label={isHindi ? 'पासवर्ड दिखाएं या छिपाएं' : 'Show or hide password'}
    >
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );
  return (
    <div className="grid-3-col gap-3">
      <div>
        <label className="form-label required">{isHindi ? 'लॉगिन उपयोगकर्ता नाम' : 'Login Username'}</label>
        <input
          className="form-control"
          disabled={disabled}
          autoComplete="off"
          value={value.username}
          onChange={(e) => set({ username: e.target.value.toLowerCase() })}
          placeholder="e.g. depot_kanpur"
        />
      </div>
      <div>
        <label className="form-label required">{isHindi ? 'पासवर्ड' : 'Password'}</label>
        <div className="flex gap-1">
          <input
            className="form-control"
            type={show ? 'text' : 'password'}
            disabled={disabled}
            autoComplete="new-password"
            value={value.password}
            onChange={(e) => set({ password: e.target.value })}
          />
          {eye}
        </div>
        <p className="micro muted mt-xs">{isHindi ? 'न्यूनतम 8 अक्षर, बड़ा + छोटा अक्षर + अंक।' : 'Min 8 chars, capital + small + digit.'}</p>
      </div>
      <div>
        <label className="form-label required">{isHindi ? 'पासवर्ड की पुष्टि करें' : 'Confirm Password'}</label>
        <input
          className="form-control"
          type={show ? 'text' : 'password'}
          disabled={disabled}
          autoComplete="new-password"
          value={value.confirmPassword}
          onChange={(e) => set({ confirmPassword: e.target.value })}
        />
      </div>
    </div>
  );
}
