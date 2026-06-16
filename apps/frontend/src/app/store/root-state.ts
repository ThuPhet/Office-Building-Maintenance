import { create } from 'zustand';

import type { RoleCode } from '@/shared/constants/roles';

interface RootState {
  activeRoleShell: RoleCode | null;
  setActiveRoleShell: (role: RoleCode | null) => void;
}

export const useRootState = create<RootState>((set) => ({
  activeRoleShell: null,
  setActiveRoleShell: (role) => set({ activeRoleShell: role })
}));
