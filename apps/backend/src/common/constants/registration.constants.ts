export const REGISTRATION_REQUEST_STATUS = {
  PendingApproval: 'PendingApproval',
  Approved: 'Approved',
  Rejected: 'Rejected'
} as const;

export type RegistrationRequestStatus =
  (typeof REGISTRATION_REQUEST_STATUS)[keyof typeof REGISTRATION_REQUEST_STATUS];

export const PUBLIC_REGISTRATION_ROLE_CODES = [
  'EMPLOYEE',
  'TECHNICIAN'
] as const;

export type PublicRegistrationRoleCode =
  (typeof PUBLIC_REGISTRATION_ROLE_CODES)[number];
