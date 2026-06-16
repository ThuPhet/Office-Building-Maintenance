import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import { useChangePassword } from '@/features/auth/hooks/use-change-password';
import { useCurrentUser } from '@/features/auth/hooks/use-current-user';
import { useUpdateAvatar } from '@/features/auth/hooks/use-update-avatar';
import { useUpdateProfile } from '@/features/auth/hooks/use-update-profile';
import type { CurrentUser } from '@/features/auth/types/auth.types';
import { useNotificationPreferences } from '@/features/notifications/hooks/use-notification-preferences';
import { useUpdateNotificationPreferences } from '@/features/notifications/hooks/use-update-notification-preferences';
import type {
  NotificationEventGroups,
  NotificationPreferences
} from '@/features/notifications/types/notification.types';
import { ApiClientError } from '@/shared/lib/api-client';
import { resolveApiAssetUrl } from '@/shared/lib/api-assets';
import { Button, ErrorState, Input, LoadingSkeleton, Select } from '@/shared/ui';

import { useExportManagerSystemData } from '../hooks/use-export-manager-system-data';
import { useManagerSettings } from '../hooks/use-manager-settings';
import { useUpdateManagerAppearance } from '../hooks/use-update-manager-appearance';
import { useUpdateSystemConfiguration } from '../hooks/use-update-system-configuration';
import type {
  ManagerAppearancePreferences,
  ManagerSettings
} from '../types/settings.types';

const DEFAULT_EVENT_GROUPS: NotificationEventGroups = {
  newMaintenanceRequests: true,
  taskAssigned: true,
  taskCompletion: true,
  systemAnnouncements: true
};

const notificationRows: Array<{
  key: keyof NotificationEventGroups;
  title: string;
  description: string;
}> = [
  {
    key: 'newMaintenanceRequests',
    title: 'New Maintenance Requests',
    description: 'Email alerts for newly submitted requests'
  },
  {
    key: 'taskAssigned',
    title: 'Task Assigned',
    description: 'Alerts when a task is assigned to you'
  },
  {
    key: 'taskCompletion',
    title: 'Task Completion',
    description: 'Notifications when a request is resolved'
  },
  {
    key: 'systemAnnouncements',
    title: 'System Announcements',
    description: 'Important updates from FacilityOS'
  }
];

const workloadOptions = [3, 5, 8, 10, 15, 20].map((value) => ({
  value: String(value),
  label: `${value} Active Tasks`
}));

const languageOptions = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'vi-VN', label: 'Vietnamese (VN)' }
];

const baseTimeZoneOptions = [
  { value: 'Asia/Saigon', label: '(UTC+07:00) Asia/Saigon' },
  { value: 'America/New_York', label: '(UTC-05:00) Eastern Time' },
  { value: 'America/Chicago', label: '(UTC-06:00) Central Time' },
  { value: 'America/Denver', label: '(UTC-07:00) Mountain Time' },
  { value: 'America/Los_Angeles', label: '(UTC-08:00) Pacific Time' }
];

export function ManagerSystemSettings() {
  const settingsQuery = useManagerSettings();
  const userQuery = useCurrentUser();
  const preferencesQuery = useNotificationPreferences();

  if (
    settingsQuery.isLoading ||
    userQuery.isLoading ||
    preferencesQuery.isLoading
  ) {
    return (
      <section className="mgr-settings">
        <LoadingSkeleton lines={16} />
      </section>
    );
  }

  if (
    settingsQuery.isError ||
    userQuery.isError ||
    preferencesQuery.isError ||
    !settingsQuery.data ||
    !userQuery.data ||
    !preferencesQuery.data
  ) {
    return (
      <ErrorState
        action={
          <Button
            onClick={() => {
              void Promise.all([
                settingsQuery.refetch(),
                userQuery.refetch(),
                preferencesQuery.refetch()
              ]);
            }}
            type="button"
          >
            Retry
          </Button>
        }
        description="System settings could not be loaded."
        title="Unable to load settings"
      />
    );
  }

  const settings = settingsQuery.data;

  return (
    <section className="mgr-settings" aria-label="System Settings">
      <div className="mgr-settings__grid">
        <ProfileSettingsCard
          canEdit={settings.capabilities.canEditProfile}
          user={userQuery.data}
        />
        <PasswordSecurityCard
          canChangePassword={settings.capabilities.canChangePassword}
        />
        <NotificationPreferencesSettingsCard
          canUpdate={settings.capabilities.canUpdateNotifications}
          preferences={preferencesQuery.data}
        />
        <SystemConfigurationCard settings={settings} />
        <AppearanceCard appearance={settings.appearance} settings={settings} />
        <DataManagementCard capabilities={settings.capabilities} />
      </div>
    </section>
  );
}

function ProfileSettingsCard({
  canEdit,
  user
}: {
  canEdit: boolean;
  user: CurrentUser;
}) {
  const updateProfile = useUpdateProfile();
  const updateAvatar = useUpdateAvatar();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({
    fullName: user.fullName,
    phone: user.phone ?? ''
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    setDraft({
      fullName: user.fullName,
      phone: user.phone ?? ''
    });
  }, [user.fullName, user.phone]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!canEdit) {
      return;
    }

    setMessage('');
    await updateProfile.mutateAsync({
      fullName: draft.fullName.trim(),
      phone: draft.phone.trim() || null
    });
    setIsEditing(false);
    setMessage('Profile saved.');
  }

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || !canEdit) {
      return;
    }

    setMessage('');
    await updateAvatar.mutateAsync(file);
    event.target.value = '';
    setMessage('Picture updated.');
  }

  return (
    <Card title="User Profile Settings">
      <form className="mgr-settings-profile" onSubmit={handleSubmit}>
        <div className="mgr-settings-profile__avatar-row">
          <span className="mgr-settings-profile__avatar" aria-hidden="true">
            {user.avatarUrl ? (
              <img alt="" src={resolveApiAssetUrl(user.avatarUrl)} />
            ) : (
              getInitials(user.fullName)
            )}
          </span>
          <input
            accept="image/jpeg,image/png"
            aria-label="Change Picture"
            className="mgr-settings-profile__avatar-input"
            onChange={handleAvatarChange}
            ref={avatarInputRef}
            type="file"
          />
          <Button
            disabled={!canEdit}
            isLoading={updateAvatar.isPending}
            onClick={() => avatarInputRef.current?.click()}
            type="button"
            variant="secondary"
          >
            Change Picture
          </Button>
        </div>

        <Input
          disabled={!isEditing || !canEdit}
          label="Full Name"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              fullName: event.target.value
            }))
          }
          value={draft.fullName}
        />
        <Input disabled label="Email Address" value={user.email} />
        <Input
          disabled={!isEditing || !canEdit}
          label="Phone Number"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              phone: event.target.value
            }))
          }
          value={draft.phone}
        />
        <Input disabled label="Job Role" value="Facility Manager" />

        {updateProfile.isError || updateAvatar.isError ? (
          <StatusMessage tone="error">
            {toErrorMessage(
              updateProfile.error ?? updateAvatar.error,
              'Profile could not be saved.'
            )}
          </StatusMessage>
        ) : null}
        {message ? <StatusMessage tone="success">{message}</StatusMessage> : null}

        <footer className="mgr-settings-card__actions">
          <Button
            disabled={!canEdit}
            onClick={() => {
              setIsEditing((current) => !current);
              setMessage('');
            }}
            type="button"
            variant="secondary"
          >
            Edit
          </Button>
          <Button
            disabled={!canEdit || !isEditing}
            isLoading={updateProfile.isPending}
            type="submit"
          >
            Save Changes
          </Button>
        </footer>
      </form>
    </Card>
  );
}

function PasswordSecurityCard({
  canChangePassword
}: {
  canChangePassword: boolean;
}) {
  const mutation = useChangePassword();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [validationError, setValidationError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setValidationError('');
    setSuccessMessage('');

    if (!canChangePassword) {
      return;
    }

    if (form.newPassword.length < 8) {
      setValidationError('New password must be at least 8 characters.');
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    await mutation.mutateAsync({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword
    });
    setForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setSuccessMessage('Password updated.');
  }

  return (
    <Card title="Password & Security">
      <form className="mgr-settings-form" onSubmit={handleSubmit}>
        <Input
          disabled={!canChangePassword}
          label="Current Password"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              currentPassword: event.target.value
            }))
          }
          type="password"
          value={form.currentPassword}
        />
        <Input
          disabled={!canChangePassword}
          label="New Password"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              newPassword: event.target.value
            }))
          }
          placeholder="Enter new password"
          type="password"
          value={form.newPassword}
        />
        <Input
          disabled={!canChangePassword}
          label="Confirm New Password"
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              confirmPassword: event.target.value
            }))
          }
          placeholder="Confirm new password"
          type="password"
          value={form.confirmPassword}
        />

        {validationError ? (
          <StatusMessage tone="error">{validationError}</StatusMessage>
        ) : null}
        {mutation.isError ? (
          <StatusMessage tone="error">
            {toErrorMessage(mutation.error, 'Password could not be updated.')}
          </StatusMessage>
        ) : null}
        {successMessage ? (
          <StatusMessage tone="success">{successMessage}</StatusMessage>
        ) : null}

        <footer className="mgr-settings-card__actions">
          <Button
            disabled={!canChangePassword}
            isLoading={mutation.isPending}
            type="submit"
          >
            Update Password
          </Button>
        </footer>
      </form>
    </Card>
  );
}

function NotificationPreferencesSettingsCard({
  canUpdate,
  preferences
}: {
  canUpdate: boolean;
  preferences: NotificationPreferences;
}) {
  const mutation = useUpdateNotificationPreferences();
  const [draft, setDraft] = useState<NotificationEventGroups>(
    preferences.eventGroups ?? DEFAULT_EVENT_GROUPS
  );
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    setDraft(preferences.eventGroups ?? DEFAULT_EVENT_GROUPS);
  }, [preferences.eventGroups]);

  async function handleSave() {
    setSuccessMessage('');
    await mutation.mutateAsync({ eventGroups: draft });
    setSuccessMessage('Notification preferences saved.');
  }

  return (
    <Card title="Notification Preferences">
      <div className="mgr-settings-toggle-list">
        {notificationRows.map((item) => (
          <ToggleRow
            checked={draft[item.key]}
            description={item.description}
            disabled={!canUpdate || mutation.isPending}
            key={item.key}
            onChange={(checked) => {
              setDraft((current) => ({
                ...current,
                [item.key]: checked
              }));
              setSuccessMessage('');
            }}
            title={item.title}
          />
        ))}
      </div>

      {mutation.isError ? (
        <StatusMessage tone="error">
          {toErrorMessage(mutation.error, 'Notification preferences could not be saved.')}
        </StatusMessage>
      ) : null}
      {successMessage ? (
        <StatusMessage tone="success">{successMessage}</StatusMessage>
      ) : null}

      <footer className="mgr-settings-card__actions">
        <Button
          disabled={!canUpdate}
          isLoading={mutation.isPending}
          onClick={handleSave}
          type="button"
        >
          Save Preferences
        </Button>
      </footer>
    </Card>
  );
}

function SystemConfigurationCard({ settings }: { settings: ManagerSettings }) {
  const mutation = useUpdateSystemConfiguration();
  const canUpdate = settings.capabilities.canUpdateSystemConfiguration;
  const [draft, setDraft] = useState({
    defaultPriorityCode: settings.systemConfiguration.defaultPriorityCode,
    technicianWorkloadLimit: String(
      settings.systemConfiguration.technicianWorkloadLimit
    )
  });
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    setDraft({
      defaultPriorityCode: settings.systemConfiguration.defaultPriorityCode,
      technicianWorkloadLimit: String(
        settings.systemConfiguration.technicianWorkloadLimit
      )
    });
  }, [
    settings.systemConfiguration.defaultPriorityCode,
    settings.systemConfiguration.technicianWorkloadLimit
  ]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSuccessMessage('');
    await mutation.mutateAsync({
      defaultPriorityCode: draft.defaultPriorityCode,
      technicianWorkloadLimit: Number(draft.technicianWorkloadLimit)
    });
    setSuccessMessage('Configuration saved.');
  }

  return (
    <Card title="System Configuration">
      <form className="mgr-settings-form" onSubmit={handleSave}>
        <Select
          disabled={!canUpdate}
          label="Default Request Priority"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              defaultPriorityCode: event.target.value
            }))
          }
          options={settings.priorities.map((priority) => ({
            value: priority.code,
            label: priority.name
          }))}
          value={draft.defaultPriorityCode}
        />
        <Select
          disabled={!canUpdate}
          label="Technician Workload Limit"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              technicianWorkloadLimit: event.target.value
            }))
          }
          options={workloadOptions}
          value={draft.technicianWorkloadLimit}
        />
        <Select
          disabled
          helperText="Auto-assignment is not enabled for this V1 backend."
          label="Auto-assignment Rules"
          options={[{ value: 'DISABLED', label: 'Disabled - Manual Assignment' }]}
          value="DISABLED"
        />
        <label className="ui-field">
          <span className="ui-field__label">Maintenance Categories</span>
          <button className="mgr-settings-category-button" disabled type="button">
            Manage Categories
          </button>
          <span className="ui-field__helper">
            {settings.categories.length} backend categories available.
          </span>
        </label>

        {mutation.isError ? (
          <StatusMessage tone="error">
            {toErrorMessage(mutation.error, 'Configuration could not be saved.')}
          </StatusMessage>
        ) : null}
        {successMessage ? (
          <StatusMessage tone="success">{successMessage}</StatusMessage>
        ) : null}

        <footer className="mgr-settings-card__actions">
          <Button disabled={!canUpdate} isLoading={mutation.isPending} type="submit">
            Save Configuration
          </Button>
        </footer>
      </form>
    </Card>
  );
}

function AppearanceCard({
  appearance,
  settings
}: {
  appearance: ManagerAppearancePreferences;
  settings: ManagerSettings;
}) {
  const mutation = useUpdateManagerAppearance();
  const canUpdate = settings.capabilities.canUpdateAppearance;
  const browserTimeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || appearance.timeZone;
  const timeZoneOptions = useMemo(() => {
    const options = [...baseTimeZoneOptions];

    for (const value of [appearance.timeZone, browserTimeZone]) {
      if (!options.some((option) => option.value === value)) {
        options.unshift({ value, label: value });
      }
    }

    return options;
  }, [appearance.timeZone, browserTimeZone]);
  const [draft, setDraft] = useState(appearance);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    setDraft(appearance);
  }, [appearance]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSuccessMessage('');
    await mutation.mutateAsync(draft);
    setSuccessMessage('Appearance saved.');
  }

  return (
    <Card title="Appearance & Interface">
      <form className="mgr-settings-form" onSubmit={handleSave}>
        <Select
          disabled={!canUpdate}
          label="Theme Mode"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              themeMode: event.target.value as ManagerAppearancePreferences['themeMode']
            }))
          }
          options={[
            { value: 'SYSTEM_LIGHT', label: 'System Default (Light)' }
          ]}
          value={draft.themeMode}
        />
        <Select
          disabled={!canUpdate}
          label="Language"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              language: event.target.value
            }))
          }
          options={languageOptions}
          value={draft.language}
        />
        <Select
          disabled={!canUpdate}
          label="Time Zone"
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              timeZone: event.target.value
            }))
          }
          options={timeZoneOptions}
          value={draft.timeZone}
        />

        {mutation.isError ? (
          <StatusMessage tone="error">
            {toErrorMessage(mutation.error, 'Appearance could not be saved.')}
          </StatusMessage>
        ) : null}
        {successMessage ? (
          <StatusMessage tone="success">{successMessage}</StatusMessage>
        ) : null}

        <footer className="mgr-settings-card__actions">
          <Button disabled={!canUpdate} isLoading={mutation.isPending} type="submit">
            Save Appearance
          </Button>
        </footer>
      </form>
    </Card>
  );
}

function DataManagementCard({
  capabilities
}: {
  capabilities: ManagerSettings['capabilities'];
}) {
  const exportMutation = useExportManagerSystemData();
  const [message, setMessage] = useState('');

  async function handleExport() {
    setMessage('');
    const blob = await exportMutation.mutateAsync();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `facilityos-system-data-${date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Export started.');
  }

  return (
    <Card title="Data Management">
      <div className="mgr-settings-data-actions">
        <DataAction
          action={
            <Button
              disabled={!capabilities.canExportSystemData}
              isLoading={exportMutation.isPending}
              onClick={handleExport}
              type="button"
              variant="secondary"
            >
              Export
            </Button>
          }
          description="Download reports and requests as CSV"
          icon={<DownloadIcon />}
          title="Export System Data"
        />
        <DataAction
          action={
            <Button disabled type="button" variant="secondary">
              Backup
            </Button>
          }
          description="Create a snapshot of all current data"
          disabled={!capabilities.canBackupDatabase}
          icon={<DatabaseIcon />}
          title="Backup Database"
        />
        <DataAction
          action={
            <Button disabled type="button" variant="secondary">
              Restore
            </Button>
          }
          description="Revert system to a previous state"
          disabled={!capabilities.canRestoreBackup}
          icon={<RestoreIcon />}
          title="Restore Backup"
        />
      </div>

      {exportMutation.isError ? (
        <StatusMessage tone="error">
          {toErrorMessage(exportMutation.error, 'System data could not be exported.')}
        </StatusMessage>
      ) : null}
      {message ? <StatusMessage tone="success">{message}</StatusMessage> : null}
    </Card>
  );
}

function Card({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="mgr-settings-card">
      <header className="mgr-settings-card__header">
        <h2>{title}</h2>
      </header>
      <div className="mgr-settings-card__body">{children}</div>
    </section>
  );
}

function ToggleRow({
  checked,
  description,
  disabled,
  onChange,
  title
}: {
  checked: boolean;
  description: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  title: string;
}) {
  return (
    <label className="mgr-settings-toggle-row">
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <input
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      <span aria-hidden="true" className="mgr-settings-toggle" />
    </label>
  );
}

function DataAction({
  action,
  description,
  disabled,
  icon,
  title
}: {
  action: ReactNode;
  description: string;
  disabled?: boolean;
  icon: ReactNode;
  title: string;
}) {
  return (
    <div className={`mgr-settings-data-action${disabled ? ' is-disabled' : ''}`}>
      <span className="mgr-settings-data-action__icon">{icon}</span>
      <span className="mgr-settings-data-action__copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      {action}
    </div>
  );
}

function StatusMessage({
  children,
  tone
}: {
  children: ReactNode;
  tone: 'error' | 'success';
}) {
  return (
    <p className={`mgr-settings-message mgr-settings-message--${tone}`}>
      {children}
    </p>
  );
}

function getInitials(name?: string | null) {
  const initials = name
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return initials || 'U';
}

function toErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiClientError ? error.message : fallback;
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 4v10m0 0 4-4m-4 4-4-4M5 15.5v1.2A3.3 3.3 0 0 0 8.3 20h7.4a3.3 3.3 0 0 0 3.3-3.3v-1.2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 7c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3Zm0 0v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function RestoreIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 8v5h5M5.8 13A7 7 0 1 0 8 6.7L5 8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
