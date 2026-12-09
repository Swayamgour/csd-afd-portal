import { formatDateLocale, getLocaleCode } from '../i18n/index.js';

/**
 * Enterprise Formatting Utilities for CSD AFD Portal
 */

export function formatCurrency(amount, decimals = 0) {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    return '₹ 0';
  }
  return new Intl.NumberFormat(getLocaleCode(), {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(amount));
}

export function formatDate(dateStr, includeTime = false) {
  return formatDateLocale(dateStr, includeTime);
}

export function formatNumber(num) {
  if (num === undefined || num === null || Number.isNaN(Number(num))) return '0';
  return new Intl.NumberFormat(getLocaleCode()).format(Number(num));
}
