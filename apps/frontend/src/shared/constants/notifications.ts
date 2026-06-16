import type { BadgeVariant } from '@/shared/ui';

export const NOTIFICATION_TYPES = {
  REGISTRATION_REQUEST_CREATED: 'REGISTRATION_REQUEST_CREATED',
  ACCOUNT_APPROVED: 'ACCOUNT_APPROVED',
  REQUEST_SUBMITTED: 'REQUEST_SUBMITTED',
  REQUEST_REJECTED: 'REQUEST_REJECTED',
  REQUEST_TRIAGED: 'REQUEST_TRIAGED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
  TASK_UNASSIGNED: 'TASK_UNASSIGNED',
  REQUEST_ASSIGNED: 'REQUEST_ASSIGNED',
  WORK_STATUS_CHANGED: 'WORK_STATUS_CHANGED',
  REQUEST_RESOLVED: 'REQUEST_RESOLVED',
  REQUEST_CLOSED: 'REQUEST_CLOSED',
  REQUEST_REOPENED: 'REQUEST_REOPENED',
  COMMENT_ADDED: 'COMMENT_ADDED'
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

interface NotificationPresentation {
  label: string;
  badgeVariant: BadgeVariant;
  accentClass: string;
}

export const NOTIFICATION_PRESENTATION: Record<
  NotificationType,
  NotificationPresentation
> = {
  REGISTRATION_REQUEST_CREATED: {
    label: 'Registration',
    badgeVariant: 'info',
    accentClass: 'notification-accent--info'
  },
  ACCOUNT_APPROVED: {
    label: 'Account',
    badgeVariant: 'success',
    accentClass: 'notification-accent--success'
  },
  REQUEST_SUBMITTED: {
    label: 'Submitted',
    badgeVariant: 'info',
    accentClass: 'notification-accent--info'
  },
  REQUEST_REJECTED: {
    label: 'Rejected',
    badgeVariant: 'danger',
    accentClass: 'notification-accent--danger'
  },
  REQUEST_TRIAGED: {
    label: 'Triaged',
    badgeVariant: 'primary',
    accentClass: 'notification-accent--primary'
  },
  TASK_ASSIGNED: {
    label: 'Assigned',
    badgeVariant: 'primary',
    accentClass: 'notification-accent--primary'
  },
  TASK_UNASSIGNED: {
    label: 'Unassigned',
    badgeVariant: 'warning',
    accentClass: 'notification-accent--warning'
  },
  REQUEST_ASSIGNED: {
    label: 'Assigned',
    badgeVariant: 'primary',
    accentClass: 'notification-accent--primary'
  },
  WORK_STATUS_CHANGED: {
    label: 'Status update',
    badgeVariant: 'warning',
    accentClass: 'notification-accent--warning'
  },
  REQUEST_RESOLVED: {
    label: 'Resolved',
    badgeVariant: 'success',
    accentClass: 'notification-accent--success'
  },
  REQUEST_CLOSED: {
    label: 'Closed',
    badgeVariant: 'success',
    accentClass: 'notification-accent--success'
  },
  REQUEST_REOPENED: {
    label: 'Reopened',
    badgeVariant: 'warning',
    accentClass: 'notification-accent--warning'
  },
  COMMENT_ADDED: {
    label: 'Comment',
    badgeVariant: 'info',
    accentClass: 'notification-accent--info'
  }
};

export function getNotificationPresentation(type?: string) {
  if (type && type in NOTIFICATION_PRESENTATION) {
    return NOTIFICATION_PRESENTATION[type as NotificationType];
  }

  return {
    label: 'Update',
    badgeVariant: 'neutral',
    accentClass: 'notification-accent--neutral'
  } satisfies NotificationPresentation;
}
