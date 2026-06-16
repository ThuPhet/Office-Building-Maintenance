import { ProfileAvatarUploader } from '@/features/auth/components/profile-avatar-uploader';
import type { TechnicianProfile } from '@/features/technicians/types/technician.types';

interface TechnicianProfileSummaryCardProps {
  profile: TechnicianProfile['profile'];
  onEdit: () => void;
}

export function TechnicianProfileSummaryCard({
  onEdit,
  profile
}: TechnicianProfileSummaryCardProps) {
  return (
    <article className="technician-profile-card">
      <div className="technician-profile-card__identity">
        <ProfileAvatarUploader
          avatarUrl={profile.avatarUrl}
          fullName={profile.fullName}
        />
        <h2>{profile.fullName}</h2>
        <span className="technician-profile-role">Technician</span>
      </div>

      <dl className="technician-profile-info">
        <InfoRow icon={<MailIcon />} label="Email Address" value={profile.email} />
        <InfoRow
          icon={<PhoneIcon />}
          label="Phone Number"
          value={profile.phone ?? 'Not recorded'}
        />
        <InfoRow label="Username" value={profile.username} icon={<UserIcon />} />
        <InfoRow
          icon={<CalendarIcon />}
          label="Joined"
          value={formatJoinedDate(profile.createdAt)}
        />
      </dl>

      <button
        className="technician-profile-edit-button"
        onClick={onEdit}
        type="button"
      >
        <PencilIcon />
        Edit Profile Info
      </button>
    </article>
  );
}

function InfoRow({
  icon,
  label,
  value
}: {
  icon: JSX.Element;
  label: string;
  value: string;
}) {
  return (
    <div>
      <dt>{icon}</dt>
      <dd>
        <span>{label}</span>
        <strong>{value}</strong>
      </dd>
    </div>
  );
}

function formatJoinedDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric'
  }).format(new Date(value));
}

function MailIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M4.5 7.2h15v10.2h-15V7.2Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <path
        d="m5.3 8 6.7 5.1L18.7 8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M8.4 5.4 6.8 7a2 2 0 0 0-.4 2.2 18.1 18.1 0 0 0 8.4 8.4 2 2 0 0 0 2.2-.4l1.6-1.6-3-3-1.4 1.4a12.1 12.1 0 0 1-4.2-4.2l1.4-1.4-3-3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M16.4 18.5a4.4 4.4 0 0 0-8.8 0M12 12.8a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M6.5 5.2v2.4M17.5 5.2v2.4M4.8 9h14.4M5.5 6.6h13v12.2h-13V6.6Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="m5 18.7 3.3-.7 9.2-9.2a2 2 0 0 0-2.8-2.8l-9.2 9.2L5 18.7Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
