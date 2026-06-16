export const ROLE_CODES = ['EMPLOYEE', 'TECHNICIAN', 'MANAGER'] as const;

export type RoleCode = (typeof ROLE_CODES)[number];
