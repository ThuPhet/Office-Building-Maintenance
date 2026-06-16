export const REQUEST_STATUS = {
  Submitted: 'Submitted',
  InReview: 'InReview',
  Assigned: 'Assigned',
  InProgress: 'InProgress',
  OnHold: 'OnHold',
  Resolved: 'Resolved',
  Closed: 'Closed',
  Rejected: 'Rejected'
} as const;

export const REQUEST_STATUS_CODES = [
  REQUEST_STATUS.Submitted,
  REQUEST_STATUS.InReview,
  REQUEST_STATUS.Assigned,
  REQUEST_STATUS.InProgress,
  REQUEST_STATUS.OnHold,
  REQUEST_STATUS.Resolved,
  REQUEST_STATUS.Closed,
  REQUEST_STATUS.Rejected
] as const;

export type RequestStatusCode = (typeof REQUEST_STATUS_CODES)[number];

export const MANAGER_QUEUE_STATUS_CODES = [
  REQUEST_STATUS.Submitted,
  REQUEST_STATUS.InReview,
  REQUEST_STATUS.Rejected
] as const;

export const REJECTABLE_STATUS_CODES = [
  REQUEST_STATUS.Submitted,
  REQUEST_STATUS.InReview
] as const;

export const ACTIVE_ASSIGNMENT_STATUS_CODES = [
  REQUEST_STATUS.Assigned,
  REQUEST_STATUS.InProgress,
  REQUEST_STATUS.OnHold
] as const;

export const CLOSEOUT_REOPENABLE_STATUS_CODES = [
  REQUEST_STATUS.Resolved,
  REQUEST_STATUS.Closed
] as const;
