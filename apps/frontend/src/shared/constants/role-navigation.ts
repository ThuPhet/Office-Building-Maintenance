import type { RoleCode } from '@/shared/constants/roles';

export interface RoleNavigationItem {
  label: string;
  to: string;
  end?: boolean;
}

export const ROLE_HOME_PATHS: Record<RoleCode, string> = {
  EMPLOYEE: '/employee/requests',
  MANAGER: '/manager/dashboard',
  TECHNICIAN: '/technician/dashboard'
};

export const ROLE_NAVIGATION: Record<RoleCode, RoleNavigationItem[]> = {
  EMPLOYEE: [
    { label: 'My Requests', to: '/employee/requests', end: true },
    { label: 'Create new request', to: '/employee/requests/new' }
  ],
  MANAGER: [
    { label: 'Dashboard', to: '/manager/dashboard' },
    { label: 'Queue', to: '/manager/queue' },
    { label: 'All Requests', to: '/manager/requests' },
    { label: 'Technicians', to: '/manager/technicians' },
    { label: 'Reports', to: '/manager/reports' },
    {
      label: 'Registration Requests',
      to: '/manager/registration-requests'
    },
    { label: 'Settings', to: '/manager/settings' }
  ],
  TECHNICIAN: [
    { label: 'Dashboard', to: '/technician/dashboard' },
    { label: 'My Tasks', to: '/technician/assignments' },
    { label: 'Notifications', to: '/technician/notifications' },
    { label: 'Profile', to: '/technician/profile' }
  ]
};

export function getDefaultRolePath(role: RoleCode) {
  return ROLE_HOME_PATHS[role];
}

export function isPathAllowedForRole(path: string, role: RoleCode) {
  if (role === 'EMPLOYEE') {
    return path.startsWith('/employee');
  }

  if (role === 'MANAGER') {
    return path.startsWith('/manager');
  }

  return path.startsWith('/technician');
}

export function resolvePostLoginPath(role: RoleCode, state: unknown) {
  const fromPath = getFromPath(state);

  if (fromPath && isPathAllowedForRole(fromPath, role)) {
    return fromPath;
  }

  return getDefaultRolePath(role);
}

function getFromPath(state: unknown) {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'object' &&
    state.from !== null &&
    'pathname' in state.from &&
    typeof state.from.pathname === 'string'
  ) {
    return state.from.pathname;
  }

  return null;
}
