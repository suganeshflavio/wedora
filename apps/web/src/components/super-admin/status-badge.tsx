import { Tag } from 'antd';
import type {
  ContributionStatus,
  EventStatus,
  MemberStatus,
  OrganisationStatus,
  SubscriptionStatus,
} from '@wedora/shared-types';

type AnyStatus =
  | OrganisationStatus
  | SubscriptionStatus
  | EventStatus
  | MemberStatus
  | ContributionStatus;

const STATUS_STYLE_MAP: Record<AnyStatus, { color: string; label: string }> = {
  ACTIVE: { color: 'success', label: 'Active' },
  PUBLISHED: { color: 'success', label: 'Published' },
  CAPTURED: { color: 'success', label: 'Captured' },
  TRIAL: { color: 'gold', label: 'Trial' },
  PENDING: { color: 'gold', label: 'Pending' },
  INVITED: { color: 'processing', label: 'Invited' },
  AUTHORIZED: { color: 'processing', label: 'Authorized' },
  DRAFT: { color: 'default', label: 'Draft' },
  ARCHIVED: { color: 'default', label: 'Archived' },
  EXPIRED: { color: 'default', label: 'Expired' },
  PAST_DUE: { color: 'warning', label: 'Past Due' },
  PARTIALLY_REFUNDED: { color: 'warning', label: 'Partial Refund' },
  REFUNDED: { color: 'purple', label: 'Refunded' },
  SUSPENDED: { color: 'error', label: 'Suspended' },
  CANCELLED: { color: 'error', label: 'Cancelled' },
  FAILED: { color: 'error', label: 'Failed' },
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const config = STATUS_STYLE_MAP[status] ?? { color: 'default', label: status };
  return <Tag color={config.color}>{config.label}</Tag>;
}
