import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import '@/assets/styles/tokens.css';
import '@/assets/styles/global.css';

import { router } from '@/app/router';
import { AuthBootstrap } from '@/app/providers/auth-bootstrap';
import { QueryProvider } from '@/app/providers/query-provider';
import { ThemeProvider } from '@/app/providers/theme-provider';
import { useAuthStore } from '@/features/auth/state/auth.store';
import type { CurrentUser } from '@/features/auth/types/auth.types';
import { configureApiClient } from '@/shared/lib/api-client';

configureApiClient({
  getAccessToken: () => useAuthStore.getState().accessToken,
  onRefreshSuccess: (session) => {
    if (session.user) {
      useAuthStore
        .getState()
        .setSession(session.accessToken, session.user as CurrentUser);
    }
  },
  onAuthFailure: () => useAuthStore.getState().clearSession()
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <QueryProvider>
        <AuthBootstrap>
          <RouterProvider router={router} />
        </AuthBootstrap>
      </QueryProvider>
    </ThemeProvider>
  </React.StrictMode>
);
