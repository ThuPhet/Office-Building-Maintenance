import { create } from 'zustand';

import type { CurrentUser } from '@/features/auth/types/auth.types';

export type AuthStatus =
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';

interface AuthState {
  accessToken: string | null;
  user: CurrentUser | null;
  status: AuthStatus;
  setSession: (accessToken: string, user: CurrentUser) => void;
  clearSession: () => void;
  setStatus: (status: AuthStatus) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  status: 'idle',
  setSession: (accessToken, user) =>
    set({
      accessToken,
      user,
      status: 'authenticated'
    }),
  clearSession: () =>
    set({
      accessToken: null,
      user: null,
      status: 'unauthenticated'
    }),
  setStatus: (status) => set({ status })
}));
