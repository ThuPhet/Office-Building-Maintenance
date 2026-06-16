import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ManagerSettingsPage } from '../manager-settings-page';
import { useChangePassword } from '@/features/auth/hooks/use-change-password';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { useUpdateAvatar } from '@/features/auth/hooks/use-update-avatar';
import { useUpdateProfile } from '@/features/auth/hooks/use-update-profile';
import { useNotificationPreferences } from '@/features/notifications/hooks/use-notification-preferences';
import { useUpdateNotificationPreferences } from '@/features/notifications/hooks/use-update-notification-preferences';
import { useExportManagerSystemData } from '@/features/settings/hooks/use-export-manager-system-data';
import { useManagerSettings } from '@/features/settings/hooks/use-manager-settings';
import { useUpdateManagerAppearance } from '@/features/settings/hooks/use-update-manager-appearance';
import { useUpdateSystemConfiguration } from '@/features/settings/hooks/use-update-system-configuration';

vi.mock('@/features/settings/hooks/use-manager-settings', () => ({
  useManagerSettings: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-current-user', () => ({
  useCurrentUser: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-notification-preferences', () => ({
  useNotificationPreferences: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-update-profile', () => ({
  useUpdateProfile: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-update-avatar', () => ({
  useUpdateAvatar: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-change-password', () => ({
  useChangePassword: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-update-notification-preferences', () => ({
  useUpdateNotificationPreferences: vi.fn()
}));

vi.mock('@/features/settings/hooks/use-update-system-configuration', () => ({
  useUpdateSystemConfiguration: vi.fn()
}));

vi.mock('@/features/settings/hooks/use-update-manager-appearance', () => ({
  useUpdateManagerAppearance: vi.fn()
}));

vi.mock('@/features/settings/hooks/use-export-manager-system-data', () => ({
  useExportManagerSystemData: vi.fn()
}));

const updateProfile = vi.fn();
const updateAvatar = vi.fn();
const changePassword = vi.fn();
const updateNotifications = vi.fn();
const updateSystemConfiguration = vi.fn();
const updateAppearance = vi.fn();
const exportData = vi.fn();

describe('ManagerSettingsPage', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: vi.fn(() => 'blob:settings-export'),
        revokeObjectURL: vi.fn()
      })
    );
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    vi.mocked(useManagerSettings).mockReturnValue({
      data: managerSettings,
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useManagerSettings>);
    vi.mocked(useCurrentUser).mockReturnValue({
      data: {
        id: '3',
        username: 'manager.demo',
        email: 'manager@facilityos.local',
        fullName: 'Jane Doe',
        phone: '+1 555-0198',
        role: 'MANAGER'
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useCurrentUser>);
    vi.mocked(useNotificationPreferences).mockReturnValue({
      data: {
        newTaskAssigned: true,
        taskUpdates: true,
        overdueAlerts: true,
        weeklySummaryEmails: false,
        eventGroups: {
          newMaintenanceRequests: true,
          taskAssigned: true,
          taskCompletion: false,
          systemAnnouncements: true
        }
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useNotificationPreferences>);
    vi.mocked(useUpdateProfile).mockReturnValue({
      mutateAsync: updateProfile.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateProfile>);
    vi.mocked(useUpdateAvatar).mockReturnValue({
      mutateAsync: updateAvatar.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateAvatar>);
    vi.mocked(useChangePassword).mockReturnValue({
      mutateAsync: changePassword.mockResolvedValue({ updated: true }),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useChangePassword>);
    vi.mocked(useUpdateNotificationPreferences).mockReturnValue({
      mutateAsync: updateNotifications.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateNotificationPreferences>);
    vi.mocked(useUpdateSystemConfiguration).mockReturnValue({
      mutateAsync: updateSystemConfiguration.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateSystemConfiguration>);
    vi.mocked(useUpdateManagerAppearance).mockReturnValue({
      mutateAsync: updateAppearance.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateManagerAppearance>);
    vi.mocked(useExportManagerSystemData).mockReturnValue({
      mutateAsync: exportData.mockResolvedValue(new Blob(['csv'])),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useExportManagerSystemData>);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders six backend-backed settings cards and unsupported actions as disabled', () => {
    render(<ManagerSettingsPage />);

    expect(screen.getByRole('heading', { name: /user profile settings/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /password & security/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /notification preferences/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /system configuration/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /appearance & interface/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /data management/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /backup/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /restore/i })).toBeDisabled();
    expect(screen.getByLabelText(/auto-assignment rules/i)).toBeDisabled();
  });

  it('saves manager profile changes through auth hooks', async () => {
    const user = userEvent.setup();

    render(<ManagerSettingsPage />);

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    await user.clear(screen.getByLabelText(/full name/i));
    await user.type(screen.getByLabelText(/full name/i), 'Jane Manager');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(updateProfile).toHaveBeenCalledWith({
      fullName: 'Jane Manager',
      phone: '+1 555-0198'
    });
  });

  it('validates password confirmation before calling the API', async () => {
    const user = userEvent.setup();

    render(<ManagerSettingsPage />);

    await user.type(screen.getByLabelText(/current password/i), 'FacilityOS2026!');
    await user.type(screen.getByLabelText(/^new password/i), 'FacilityOS2027!');
    await user.type(screen.getByLabelText(/confirm new password/i), 'Mismatch2027!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('saves notification groups, system config, appearance, and export action', async () => {
    const user = userEvent.setup();

    render(<ManagerSettingsPage />);

    await user.click(screen.getByLabelText(/new maintenance requests/i));
    await user.click(screen.getByRole('button', { name: /save preferences/i }));
    await user.selectOptions(screen.getByLabelText(/default request priority/i), 'HIGH');
    await user.selectOptions(screen.getByLabelText(/technician workload limit/i), '3');
    await user.click(screen.getByRole('button', { name: /save configuration/i }));
    await user.selectOptions(screen.getByLabelText(/language/i), 'vi-VN');
    await user.click(screen.getByRole('button', { name: /save appearance/i }));
    await user.click(screen.getByRole('button', { name: /^export$/i }));

    expect(updateNotifications).toHaveBeenCalledWith({
      eventGroups: {
        newMaintenanceRequests: false,
        taskAssigned: true,
        taskCompletion: false,
        systemAnnouncements: true
      }
    });
    expect(updateSystemConfiguration).toHaveBeenCalledWith({
      defaultPriorityCode: 'HIGH',
      technicianWorkloadLimit: 3
    });
    expect(updateAppearance).toHaveBeenCalledWith({
      themeMode: 'SYSTEM_LIGHT',
      language: 'vi-VN',
      timeZone: 'Asia/Saigon'
    });
    expect(exportData).toHaveBeenCalled();
  });
});

const managerSettings = {
  statuses: [
    {
      code: 'Submitted',
      label: 'Submitted',
      terminal: false,
      displayOrder: 1
    }
  ],
  priorities: [
    {
      id: '1',
      code: 'MED',
      name: 'Medium',
      weight: 2,
      defaultSlaHours: 48
    },
    {
      id: '2',
      code: 'HIGH',
      name: 'High',
      weight: 1,
      defaultSlaHours: 24
    }
  ],
  categories: [{ id: '1', code: 'HVAC', name: 'HVAC' }],
  locations: [{ id: '1', floorNo: 2, roomCode: 'HQ-201', roomName: 'Office' }],
  roles: [{ code: 'MANAGER', name: 'Manager' }],
  upload: {
    maxFilesPerAction: 3,
    maxFileMb: 5,
    allowedMimeTypes: ['image/jpeg', 'image/png']
  },
  workflow: {
    terminalStatuses: ['Closed', 'Rejected']
  },
  systemConfiguration: {
    defaultPriorityCode: 'MED',
    technicianWorkloadLimit: 5,
    autoAssignmentMode: 'DISABLED'
  },
  appearance: {
    themeMode: 'SYSTEM_LIGHT',
    language: 'en-US',
    timeZone: 'Asia/Saigon'
  },
  capabilities: {
    canEditProfile: true,
    canChangePassword: true,
    canUpdateNotifications: true,
    canUpdateSystemConfiguration: true,
    canUpdateAppearance: true,
    canExportSystemData: true,
    canBackupDatabase: false,
    canRestoreBackup: false,
    canUseAutoAssignmentRules: false
  }
};
