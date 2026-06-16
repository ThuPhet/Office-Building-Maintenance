import { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuthStore } from '@/features/auth/state/auth.store';

import type { RoleCode } from '@/shared/constants/roles';

interface RequireRoleProps extends PropsWithChildren {
  allowedRoles: RoleCode[];
}

export function RequireRole({ allowedRoles, children }: RequireRoleProps) {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate replace to="/403" />;
  }

  return <>{children}</>;
}
