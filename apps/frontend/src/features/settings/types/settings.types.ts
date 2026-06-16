export interface ManagerSettings {
  statuses: Array<{
    code: string;
    label: string;
    terminal: boolean;
    displayOrder: number;
  }>;
  priorities: Array<{
    id: string;
    code: string;
    name: string;
    weight: number;
    defaultSlaHours: number;
  }>;
  categories: Array<{
    id: string;
    code: string;
    name: string;
  }>;
  locations: Array<{
    id: string;
    floorNo: number;
    roomCode: string;
    roomName: string;
  }>;
  roles: Array<{
    code: string;
    name: string;
  }>;
  upload: {
    maxFilesPerAction: number;
    maxFileMb: number;
    allowedMimeTypes: readonly string[];
  };
  workflow: {
    terminalStatuses: readonly string[];
  };
  systemConfiguration: {
    defaultPriorityCode: string;
    technicianWorkloadLimit: number;
    autoAssignmentMode: 'DISABLED';
  };
  appearance: ManagerAppearancePreferences;
  capabilities: {
    canEditProfile: boolean;
    canChangePassword: boolean;
    canUpdateNotifications: boolean;
    canUpdateSystemConfiguration: boolean;
    canUpdateAppearance: boolean;
    canExportSystemData: boolean;
    canBackupDatabase: boolean;
    canRestoreBackup: boolean;
    canUseAutoAssignmentRules: boolean;
  };
}

export interface UpdateSystemConfigurationInput {
  defaultPriorityCode?: string;
  technicianWorkloadLimit?: number;
}

export interface ManagerAppearancePreferences {
  themeMode: 'SYSTEM_LIGHT';
  language: string;
  timeZone: string;
}

export type UpdateManagerAppearanceInput = Partial<ManagerAppearancePreferences>;
