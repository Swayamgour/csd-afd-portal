import React from 'react';
import { CheckCircle2, Clock, AlertCircle, XCircle, Truck, ShieldAlert } from 'lucide-react';
import { useTranslation } from '../../i18n/index.js';

export function StatusBadge({ status, label: customLabel }) {
  const { t } = useTranslation();
  if (!status) return null;

  const normalized = status.toLowerCase().replace(/[\s_-]+/g, '_');
  const upperKey = normalized.toUpperCase();
  const translated = t(`common.statuses.${upperKey}`);
  const translatedOrNull = translated !== `common.statuses.${upperKey}` ? translated : null;

  let variant = 'default';
  let Icon = Clock;
  let label = status.replace(/_/g, ' ');

  switch (normalized) {
    case 'approved':
      variant = 'success';
      Icon = CheckCircle2;
      label = 'Approved (payment enabled)';
      break;

    case 'completed':
      variant = 'success';
      Icon = CheckCircle2;
      label = 'Delivery completed';
      break;

    case 'verified':
    case 'delivered':
    case 'active':
    case 'resolved':
    case 'within_sla':
      variant = 'success';
      Icon = CheckCircle2;
      break;

    case 'created':
      variant = 'warning';
      Icon = Clock;
      label = 'Pending depot approval';
      break;

    case 'processing':
      variant = 'info';
      Icon = Clock;
      label = 'Pending at depot';
      break;

    case 'refunded':
      variant = 'neutral';
      Icon = XCircle;
      label = 'Refunded';
      break;

    case 'submitted':
    case 'in_progress':
    case 'assigned':
    case 'payment_completed':
    case 'in_transit':
    case 'ready_for_delivery':
    case 'urc_verified':
    case 'depot_approved':
      variant = 'info';
      Icon = Clock;
      break;

    case 'payment_pending':
      variant = 'warning';
      Icon = Clock;
      label = 'Payment pending';
      break;

    case 'pending':
    case 'draft':
    case 'review':
    case 'open':
    case 'under_notice':
    case 'near_breach':
      variant = 'warning';
      Icon = AlertCircle;
      break;

    case 'supply_order_issued':
      variant = 'primary';
      Icon = Truck;
      label = 'Supply order issued (URC)';
      break;

    case 'rejected':
    case 'cancelled':
    case 'failed':
    case 'blocked':
    case 'breached':
    case 'account_locked':
      variant = 'danger';
      Icon = XCircle;
      break;

    case 'escalated':
      variant = 'danger';
      Icon = ShieldAlert;
      break;

    default:
      variant = 'neutral';
      Icon = Clock;
  }

  return (
    <span className={`status-badge status-${variant}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{customLabel || translatedOrNull || label}</span>
    </span>
  );
}

export default StatusBadge;
