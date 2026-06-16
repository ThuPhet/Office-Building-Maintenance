import { PropsWithChildren } from 'react';

import { useAuthBootstrap } from '@/features/auth/hooks/use-auth-bootstrap';

export function AuthBootstrap({ children }: PropsWithChildren) {
  useAuthBootstrap();

  return <>{children}</>;
}
