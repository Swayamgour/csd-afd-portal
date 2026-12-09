// SBIePay / NSDL SurePay (NDML) are hosted redirect gateways: POST /payments/initiate returns
//   checkout: { type: 'FORM_POST', action, fields }
// and the browser submits a POST form with those exact signed/encrypted fields.
// The return redirects to /payments/result?paymentId=..&status=.. where the status query param
// is only informational; the UI fetches the verified status from GET /payments/:id/status.

import { tStatic } from '../i18n/index.js';

const PENDING_KEY = 'csd_pending_gateway_payment';

export function isValidGatewayActionUrl(action) {
  if (!action || typeof action !== 'string') return false;
  try {
    const parsed = new URL(action);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isFormPostCheckout = (checkout) =>
  checkout?.type === 'FORM_POST' &&
  isValidGatewayActionUrl(checkout.action) &&
  Boolean(checkout.fields) &&
  typeof checkout.fields === 'object' &&
  !Array.isArray(checkout.fields) &&
  Object.keys(checkout.fields).length > 0;

export function rememberPendingPayment(info) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ...info, at: Date.now() }));
  } catch {
    /* storage can be blocked; the result page still works from the URL */
  }
}

export function readPendingPayment() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
  } catch {
    return null;
  }
}

export function clearPendingPayment() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

export function submitGatewayForm(checkout) {
  if (!isFormPostCheckout(checkout)) {
    throw new Error('Payment gateway returned an invalid checkout payload. Please try again.');
  }
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkout.action;
  form.style.display = 'none';

  // Preserve exact signed/encrypted fields returned by backend without mutating or appending parameters
  Object.entries(checkout.fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value == null ? '' : String(value);
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

export const GATEWAY_LABELS = {
  SBIEPAY: 'SBIePay',
  NDML: 'NSDL SurePay',
  DIRECT_TRANSFER: 'Direct bank transfer',
};

export const gatewayLabel = (g) => {
  const code = String(g || '').toUpperCase();
  if (!code) return '—';
  const translated = tStatic(`common.gateways.${code}`);
  return translated !== `common.gateways.${code}` ? translated : (GATEWAY_LABELS[code] || g || '—');
};

export function gatewayUnavailableText(reason) {
  if (reason === 'GATEWAY_DISABLED') return tStatic('common.gateways.DISABLED');
  if (reason === 'GATEWAY_NOT_VERIFIED') return tStatic('common.gateways.NOT_VERIFIED');
  if (reason === 'GATEWAY_NOT_CONFIGURED') return tStatic('common.gateways.NOT_CONFIGURED');
  return tStatic('common.gateways.UNAVAILABLE');
}
