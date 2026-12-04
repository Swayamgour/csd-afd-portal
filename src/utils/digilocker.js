// DigiLocker (MeriPehchaan) sign-in / registration / linking for beneficiaries.
// The browser is sent to the backend, which redirects to DigiLocker and finally back to
// /auth/digilocker/callback?status=ok&mode=..&ticket=..  (or status=error&code=..)

import { API_BASE_URL } from '../config/env.js';

const API_BASE = API_BASE_URL;

const BIND_KEY = 'csd_dl_bind';

/** Secret that ties the returned ticket to this browser tab. */
export const getDigiLockerBind = () => sessionStorage.getItem(BIND_KEY) || '';

// crypto.subtle needs HTTPS (or localhost)
async function createBindHash() {
  const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const bind = hex(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(BIND_KEY, bind);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bind));
  return hex(new Uint8Array(digest));
}

export async function startDigiLocker(mode, options = {}) {
  const m = String(mode).toUpperCase();
  if (!['LOGIN', 'REGISTER'].includes(m)) throw new Error('Invalid DigiLocker mode');
  const params = new URLSearchParams({ mode: m });
  if (options.dlFlow === 'signup') params.set('dl_flow', 'signup');
  if (options.prompt === 'login' || options.prompt === 'login_mobile') params.set('prompt', options.prompt);
  if (options.loginHint) params.set('login_hint', String(options.loginHint));
  params.set('bindHash', await createBindHash());
  window.location.assign(`${API_BASE}/auth/digilocker/start?${params.toString()}`);
}

const MESSAGES = {
  INVALID_BIND: 'The DigiLocker request was not valid. Please start again.',
  DIGILOCKER_DISABLED: 'DigiLocker sign-in is not available right now. Please use your User ID and password.',
  ACCESS_DENIED: 'You did not allow access in DigiLocker. Please try again and tap "Allow".',
  NO_CODE: 'DigiLocker did not return an authorisation. Please try again.',
  MISSING_STATE: 'The DigiLocker session was not valid. Please start again.',
  STATE_INVALID: 'The DigiLocker session expired or was already used. Please start again.',
  NOT_LINKED: 'This DigiLocker account is not linked to any CSD AFD account. Register with DigiLocker, or sign in with your password and link it from Account Settings.',
  ALREADY_REGISTERED: 'This DigiLocker account is already registered. Please sign in with DigiLocker instead.',
  LINKED_TO_OTHER_ACCOUNT: 'This DigiLocker account is already linked to another CSD AFD account.',
  DIGILOCKER_NOT_LINKED: 'This DigiLocker account is not linked to any CSD AFD account.',
  DIGILOCKER_TICKET_INVALID: 'Your DigiLocker session expired or was already used. Please start again.',
  DIGILOCKER_TOKEN_FAILED: 'Could not exchange DigiLocker authorization token. Please try again.',
  DIGILOCKER_PROFILE_FAILED: 'Could not retrieve your DigiLocker profile details. Please try again.',
  DIGILOCKER_NO_SUBJECT: 'DigiLocker did not provide a valid account identifier.',
  DIGILOCKER_HMAC_MISMATCH: 'DigiLocker document integrity verification failed.',
  DIGILOCKER_ERROR: 'We could not complete the DigiLocker verification. Please try again in a few minutes.',
  INVALID_ROLE: 'DigiLocker sign-in is only available for beneficiaries.',
  ACCOUNT_LOCKED: 'Your account is temporarily locked. Please try again later.',
  ACCOUNT_INACTIVE: 'Your account is inactive. Please contact the CSD helpdesk.',
};

export const digilockerMessage = (code, fallback) =>
  MESSAGES[code] || fallback || 'DigiLocker verification failed. Please try again.';
