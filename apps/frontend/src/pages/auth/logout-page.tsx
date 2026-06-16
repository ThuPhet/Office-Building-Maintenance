import { useEffect } from 'react';

import { useLogout } from '@/features/auth/hooks/use-logout';
import { LoadingSkeleton } from '@/shared/ui';

export function LogoutPage() {
  const { mutate } = useLogout();

  useEffect(() => {
    mutate();
  }, [mutate]);

  return <LoadingSkeleton lines={3} />;
}
