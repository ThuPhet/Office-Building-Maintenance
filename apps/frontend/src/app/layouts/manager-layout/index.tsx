import { Outlet } from 'react-router-dom';

import { RoleShellLayout } from '@/app/layouts/role-shell-layout';
import { ROLE_NAVIGATION } from '@/shared/constants/role-navigation';

export function ManagerLayout() {
  return (
    <RoleShellLayout
      role="MANAGER"
      title="Manager workspace"
      subtitle="Triage, dispatch, and monitor service levels across the building."
      navItems={ROLE_NAVIGATION.MANAGER}
    >
      <Outlet />
    </RoleShellLayout>
  );
}
