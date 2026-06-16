import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { TechnicianProfilePage } from '../technician-profile-page';
import { useChangePassword } from '@/features/auth/hooks/use-change-password';
import { useLogout } from '@/features/auth/hooks/use-logout';
import { useUpdateAvatar } from '@/features/auth/hooks/use-update-avatar';
import { useUpdateProfile } from '@/features/auth/hooks/use-update-profile';
import { useNotificationPreferences } from '@/features/notifications/hooks/use-notification-preferences';
import { useUpdateNotificationPreferences } from '@/features/notifications/hooks/use-update-notification-preferences';
import { useMyTechnicianProfile } from '@/features/technicians/hooks/use-my-technician-profile';

vi.mock('@/features/technicians/hooks/use-my-technician-profile', () => ({
  useMyTechnicianProfile: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-notification-preferences', () => ({
  useNotificationPreferences: vi.fn()
}));

vi.mock('@/features/notifications/hooks/use-update-notification-preferences', () => ({
  useUpdateNotificationPreferences: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-change-password', () => ({
  useChangePassword: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-update-profile', () => ({
  useUpdateProfile: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-update-avatar', () => ({
  useUpdateAvatar: vi.fn()
}));

vi.mock('@/features/auth/hooks/use-logout', () => ({
  useLogout: vi.fn()
}));

const savePreferences = vi.fn();
const changePassword = vi.fn();
const updateProfile = vi.fn();
const updateAvatar = vi.fn();
const logout = vi.fn();

describe('TechnicianProfilePage', () => {
  beforeEach(() => {
    vi.mocked(useMyTechnicianProfile).mockReturnValue({
      data: {
        profile: {
          id: '2',
          username: 'technician.demo',
          fullName: 'Technician Demo',
          email: 'technician@facilityos.local',
          phone: '0901234567',
          avatarUrl: '/uploads/avatars/2/avatar.png',
          accountStatus: 'Active',
          createdAt: '2026-04-02T00:00:00.000Z',
          workloadBand: 'balanced'
        },
        stats: {
          activeAssignmentCount: 3,
          completedAssignmentCount: 12,
          inProgressAssignmentCount: 2,
          overdueAssignmentCount: 1,
          completedLast30Days: 4,
          averageResolutionHours: 3.5,
          onTimeRate: 0.9
        },
        activeAssignments: [],
        recentCompleted: []
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useMyTechnicianProfile>);
    vi.mocked(useNotificationPreferences).mockReturnValue({
      data: {
        newTaskAssigned: true,
        taskUpdates: true,
        overdueAlerts: true,
        weeklySummaryEmails: false
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn()
    } as unknown as ReturnType<typeof useNotificationPreferences>);
    vi.mocked(useUpdateNotificationPreferences).mockReturnValue({
      mutateAsync: savePreferences.mockResolvedValue({
        newTaskAssigned: true,
        taskUpdates: true,
        overdueAlerts: true,
        weeklySummaryEmails: false
      }),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateNotificationPreferences>);
    vi.mocked(useChangePassword).mockReturnValue({
      mutateAsync: changePassword.mockResolvedValue({ updated: true }),
      reset: vi.fn(),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useChangePassword>);
    vi.mocked(useUpdateProfile).mockReturnValue({
      mutateAsync: updateProfile.mockResolvedValue({}),
      reset: vi.fn(),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateProfile>);
    vi.mocked(useUpdateAvatar).mockReturnValue({
      mutateAsync: updateAvatar.mockResolvedValue({}),
      isPending: false,
      isError: false
    } as unknown as ReturnType<typeof useUpdateAvatar>);
    vi.mocked(useLogout).mockReturnValue({
      mutate: logout,
      isPending: false
    } as unknown as ReturnType<typeof useLogout>);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders profile data and saves notification preferences', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TechnicianProfilePage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /user profile/i })).toBeInTheDocument();
    expect(screen.getByText('Technician Demo')).toBeInTheDocument();
    expect(screen.getByText('technician@facilityos.local')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    expect(savePreferences).toHaveBeenCalledWith({
      newTaskAssigned: true,
      taskUpdates: true,
      overdueAlerts: true,
      weeklySummaryEmails: false
    });
  });

  it('validates password confirmation before submitting', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TechnicianProfilePage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/current password/i), 'FacilityOS2026!');
    await user.type(screen.getByLabelText(/^new password/i), 'FacilityOS2027!');
    await user.type(screen.getByLabelText(/confirm new password/i), 'Mismatch2027!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('uploads a new avatar image', async () => {
    const user = userEvent.setup();
    const avatar = new File(['avatar'], 'avatar.png', { type: 'image/png' });

    render(
      <MemoryRouter>
        <TechnicianProfilePage />
      </MemoryRouter>
    );

    await user.upload(screen.getByLabelText(/change photo/i), avatar);

    expect(updateAvatar).toHaveBeenCalledWith(avatar);
  });
});
