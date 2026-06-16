import type { BadgeVariant } from '@/shared/ui/badge';

export const REQUEST_STATUS_DEFINITIONS = {
  Submitted: {
    label: 'Submitted',
    variant: 'info'
  },
  InReview: {
    label: 'In Review',
    variant: 'primary'
  },
  Assigned: {
    label: 'Assigned',
    variant: 'neutral'
  },
  InProgress: {
    label: 'In Progress',
    variant: 'primary'
  },
  OnHold: {
    label: 'On Hold',
    variant: 'warning'
  },
  Resolved: {
    label: 'Resolved',
    variant: 'success'
  },
  Closed: {
    label: 'Closed',
    variant: 'neutral'
  },
  Rejected: {
    label: 'Rejected',
    variant: 'danger'
  }
} as const satisfies Record<string, { label: string; variant: BadgeVariant }>;

export type RequestStatusCode = keyof typeof REQUEST_STATUS_DEFINITIONS;

export const REQUEST_STATUS = {
  Submitted: 'Submitted',
  InReview: 'InReview',
  Assigned: 'Assigned',
  InProgress: 'InProgress',
  OnHold: 'OnHold',
  Resolved: 'Resolved',
  Closed: 'Closed',
  Rejected: 'Rejected'
} as const satisfies Record<RequestStatusCode, RequestStatusCode>;

export const MANAGER_QUEUE_STATUSES = [
  REQUEST_STATUS.Submitted,
  REQUEST_STATUS.InReview,
  REQUEST_STATUS.Rejected
] as const;

export function ensureRequestStatusCode(
  value: string
): asserts value is RequestStatusCode {
  if (!(value in REQUEST_STATUS_DEFINITIONS)) {
    throw new Error(`Unknown request status code: ${value}`);
  }
}

export function getStatusLabel(code: string) {
  ensureRequestStatusCode(code);

  return REQUEST_STATUS_DEFINITIONS[code].label;
}

export function getStatusBadgeVariant(code: string) {
  ensureRequestStatusCode(code);

  return REQUEST_STATUS_DEFINITIONS[code].variant;
}
