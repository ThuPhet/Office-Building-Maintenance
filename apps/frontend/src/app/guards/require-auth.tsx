import { PropsWithChildren } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuthStore } from '@/features/auth/state/auth.store';
import { LoadingSkeleton } from '@/shared/ui';

export function RequireAuth({ children }: PropsWithChildren) {
  const location = useLocation();
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="route-splash">
        <LoadingSkeleton lines={4} />
      </div>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  return <>{children}</>;
}
