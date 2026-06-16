import { useEffect } from 'react';

import { refresh } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/state/auth.store';

let bootstrapPromise: Promise<void> | null = null;

export function useAuthBootstrap() {
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setStatus = useAuthStore((state) => state.setStatus);

  useEffect(() => {
    if (useAuthStore.getState().status === 'authenticated') {
      return;
    }

    if (!bootstrapPromise) {
      setStatus('loading');
      bootstrapPromise = refresh()
        .then((session) => {
          setSession(session.accessToken, session.user);
        })
        .catch(() => {
          clearSession();
        })
        .finally(() => {
          bootstrapPromise = null;
        });
    }
  }, [clearSession, setSession, setStatus]);
}
