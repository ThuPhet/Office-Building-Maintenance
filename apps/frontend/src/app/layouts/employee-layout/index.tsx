import { Outlet } from 'react-router-dom';

import { RoleShellLayout } from '@/app/layouts/role-shell-layout';
import { ROLE_NAVIGATION } from '@/shared/constants/role-navigation';

export function EmployeeLayout() {
  return (
    <RoleShellLayout
      role="EMPLOYEE"
      title="Employee workspace"
      subtitle="Track requests, prepare submissions, and follow status updates."
      navItems={ROLE_NAVIGATION.EMPLOYEE}
    >
      <Outlet />
    </RoleShellLayout>
  );
}
