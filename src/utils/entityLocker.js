// Entity Locker sign-in / linking for OEM and Dealer accounts.
import { API_BASE_URL } from '../config/env.js';

const BIND_KEY = 'csd_el_bind';
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export const getEntityLockerBind = () => sessionStorage.getItem(BIND_KEY) || '';

// crypto.subtle needs HTTPS (or localhost)
export async function startEntityLockerLogin() {
  const bind = hex(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem(BIND_KEY, bind);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bind));
  window.location.assign(`${API_BASE_URL}/auth/entitylocker/start?bindHash=${hex(new Uint8Array(digest))}`);
}

const MESSAGES = {
  ENTITYLOCKER_DISABLED: 'Entity Locker sign-in is not available right now. Please use your User ID and password.',
  ACCESS_DENIED: 'Access was not allowed in Entity Locker. Please try again.',
  STATE_INVALID: 'The Entity Locker session expired or was already used. Please start again.',
  NOT_LINKED: 'This entity is not linked to any portal account. Sign in with your User ID and password, then link it from your Profile page.',
  LINKED_TO_OTHER_ACCOUNT: 'This entity is already linked to another portal account.',
  ENTITYLOCKER_TICKET_INVALID: 'Your Entity Locker session expired or was already used. Please start again.',
  ENTITYLOCKER_TOKEN_FAILED: 'Could not complete the Entity Locker token exchange. Please try again.',
  ENTITYLOCKER_PROFILE_FAILED: 'Could not retrieve the entity details from Entity Locker.',
  INVALID_ROLE: 'Entity Locker is only for OEM and Dealer accounts.',
};

export const entityLockerMessage = (code, fallback) =>
  MESSAGES[code] || fallback || 'Entity Locker verification failed. Please try again.';
