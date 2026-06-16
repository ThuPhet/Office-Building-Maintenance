import { useState } from 'react';

import { ChangePasswordCard } from '@/features/auth/components/change-password-card';
import { EditProfileDialog } from '@/features/auth/components/edit-profile-dialog';
import { useLogout } from '@/features/auth/hooks/use-logout';
import { NotificationPreferencesCard } from '@/features/notifications/components/notification-preferences-card';
import { TechnicianProfileStats } from '@/features/technicians/components/technician-profile-stats';
import { TechnicianProfileSummaryCard } from '@/features/technicians/components/technician-profile-summary-card';
import { useMyTechnicianProfile } from '@/features/technicians/hooks/use-my-technician-profile';
import { Button, EmptyState, ErrorState, LoadingSkeleton } from '@/shared/ui';

export function TechnicianProfilePage() {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const query = useMyTechnicianProfile();
  const logoutMutation = useLogout();

  if (query.isLoading) {
    return <LoadingSkeleton lines={10} />;
  }

  if (query.isError) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void query.refetch()} type="button">
            Retry
          </Button>
        }
        description="Your profile could not be loaded."
        title="Unable to load profile"
      />
    );
  }

  if (!query.data) {
    return (
      <EmptyState
        description="No profile is available for this technician account."
        title="No profile data"
      />
    );
  }

  const profile = query.data.profile;

  return (
    <section className="technician-profile-page">
      <div className="technician-profile-page__header">
        <div>
          <h1>User Profile</h1>
          <p>Manage your personal information, security, and notification preferences.</p>
        </div>
        <button
          className="technician-profile-logout"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
          type="button"
        >
          <LogoutIcon />
          Log Out
        </button>
      </div>

      <TechnicianProfileStats stats={query.data.stats} />

      <div className="technician-profile-layout">
        <TechnicianProfileSummaryCard
          onEdit={() => setIsEditOpen(true)}
          profile={profile}
        />
        <div className="technician-profile-main-panels">
          <ChangePasswordCard />
          <NotificationPreferencesCard />
        </div>
      </div>

      <EditProfileDialog
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        profile={profile}
      />
    </section>
  );
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M10 6H6.5A1.5 1.5 0 0 0 5 7.5v9A1.5 1.5 0 0 0 6.5 18H10M14 8l4 4-4 4M18 12H9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
