import { useEffect, useState } from 'react';

import { useNotificationPreferences } from '@/features/notifications/hooks/use-notification-preferences';
import { useUpdateNotificationPreferences } from '@/features/notifications/hooks/use-update-notification-preferences';
import type {
  LegacyNotificationPreferenceKey,
  NotificationPreferences
} from '@/features/notifications/types/notification.types';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';

const preferenceItems: Array<{
  key: LegacyNotificationPreferenceKey;
  title: string;
  description: string;
}> = [
  {
    key: 'newTaskAssigned',
    title: 'New Task Assigned',
    description: 'Receive alerts when a manager assigns a new maintenance task to you.'
  },
  {
    key: 'taskUpdates',
    title: 'Task Updates',
    description: 'Get notified when details, priority, or deadlines of your tasks change.'
  },
  {
    key: 'overdueAlerts',
    title: 'Overdue Alerts',
    description: 'Immediate warnings when a task passes its required completion time.'
  },
  {
    key: 'weeklySummaryEmails',
    title: 'Weekly Summary Emails',
    description: 'Receive an email report of your performance and task statistics every Friday.'
  }
];

export function NotificationPreferencesCard() {
  const query = useNotificationPreferences();
  const mutation = useUpdateNotificationPreferences();
  const [draft, setDraft] = useState<NotificationPreferences | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (query.data) {
      setDraft(query.data);
    }
  }, [query.data]);

  if (query.isLoading) {
    return <LoadingSkeleton lines={6} />;
  }

  if (query.isError || !draft) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void query.refetch()} type="button">
            Retry
          </Button>
        }
        description="Notification preferences could not be loaded."
        title="Unable to load preferences"
      />
    );
  }

  async function handleSave() {
    if (!draft) {
      return;
    }

    setSuccessMessage('');
    await mutation.mutateAsync(draft);
    setSuccessMessage('Preferences saved.');
  }

  return (
    <section className="profile-panel preferences-panel">
      <header>
        <h2>Notification Preferences</h2>
      </header>
      <div className="preferences-panel__body">
        {preferenceItems.map((item) => (
          <label className="preference-row" key={item.key}>
            <span>
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </span>
            <input
              checked={draft[item.key]}
              onChange={(event) => {
                setDraft((current) =>
                  current
                    ? { ...current, [item.key]: event.target.checked }
                    : current
                );
                setSuccessMessage('');
              }}
              type="checkbox"
            />
            <span aria-hidden="true" className="profile-toggle" />
          </label>
        ))}
      </div>
      {mutation.isError ? (
        <p className="profile-form-message is-error">
          {mutation.error instanceof ApiClientError
            ? mutation.error.message
            : 'Preferences could not be saved.'}
        </p>
      ) : null}
      {successMessage ? (
        <p className="profile-form-message is-success">{successMessage}</p>
      ) : null}
      <footer>
        <Button isLoading={mutation.isPending} onClick={handleSave} type="button">
          Save Preferences
        </Button>
      </footer>
    </section>
  );
}
