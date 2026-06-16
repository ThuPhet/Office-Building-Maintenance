import { Navigate } from 'react-router-dom';

import { LoginForm } from '@/features/auth/components/login-form';
import { useAuthStore } from '@/features/auth/state/auth.store';
import { getDefaultRolePath } from '@/shared/constants/role-navigation';

export function LoginPage() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);

  if (status === 'authenticated' && user) {
    return <Navigate replace to={getDefaultRolePath(user.role)} />;
  }

  return <LoginForm />;
}
