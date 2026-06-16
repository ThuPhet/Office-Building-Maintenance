import type { TechnicianProfile } from '@/features/technicians/types/technician.types';

interface TechnicianProfileStatsProps {
  stats: TechnicianProfile['stats'];
}

const statItems = [
  {
    key: 'completedAssignmentCount',
    label: 'Tasks Completed',
    tone: 'success',
    icon: <CheckIcon />
  },
  {
    key: 'inProgressAssignmentCount',
    label: 'In Progress',
    tone: 'warning',
    icon: <WrenchIcon />
  },
  {
    key: 'overdueAssignmentCount',
    label: 'Overdue Tasks',
    tone: 'danger',
    icon: <AlertIcon />
  }
] as const;

export function TechnicianProfileStats({
  stats
}: TechnicianProfileStatsProps) {
  return (
    <div className="technician-profile-stats">
      {statItems.map((item) => (
        <article className="technician-profile-stat" key={item.key}>
          <span className={`technician-profile-stat__icon is-${item.tone}`}>
            {item.icon}
          </span>
          <div>
            <span>{item.label}</span>
            <strong>{stats[item.key]}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="m8.8 12.2 2.1 2.1 4.4-4.7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M14.7 5.3a4.5 4.5 0 0 0 4.1 6.2l-7.7 7.7a2.4 2.4 0 0 1-3.4-3.4l7.7-7.7a4.5 4.5 0 0 0-.7-2.8Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M10.4 4.6 2.9 17.4A1.7 1.7 0 0 0 4.4 20h15.2a1.7 1.7 0 0 0 1.5-2.6L13.6 4.6a1.8 1.8 0 0 0-3.2 0Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M12 8.8v4.4M12 16.6h.01"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
