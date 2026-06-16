import { Outlet } from 'react-router-dom';

import { RoleShellLayout } from '@/app/layouts/role-shell-layout';
import { ROLE_NAVIGATION } from '@/shared/constants/role-navigation';

export function TechnicianLayout() {
  return (
    <RoleShellLayout
      role="TECHNICIAN"
      title="Technician workspace"
      subtitle="Review assignments, update progress, and capture work evidence."
      navItems={ROLE_NAVIGATION.TECHNICIAN}
    >
      <Outlet />
    </RoleShellLayout>
  );
}
