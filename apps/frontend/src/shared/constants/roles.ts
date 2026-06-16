export const ROLE_DEFINITIONS = {
  EMPLOYEE: {
    label: 'Employee'
  },
  TECHNICIAN: {
    label: 'Technician'
  },
  MANAGER: {
    label: 'Manager'
  }
} as const;

export type RoleCode = keyof typeof ROLE_DEFINITIONS;

export function getRoleLabel(role: RoleCode) {
  return ROLE_DEFINITIONS[role].label;
}
