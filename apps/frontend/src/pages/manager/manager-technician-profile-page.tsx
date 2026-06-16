import { useNavigate, useParams } from 'react-router-dom';

import { useTechnicianProfile } from '@/features/technicians/hooks/use-technician-profile';
import type {
  TechnicianAssignment,
  TechnicianWorkloadBand
} from '@/features/technicians/types/technician.types';
import { PRIORITY_DEFINITIONS, type PriorityCode } from '@/shared/constants/priorities';
import {
  REQUEST_STATUS_DEFINITIONS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { resolveApiAssetUrl } from '@/shared/lib/api-assets';
import { Button, EmptyState, ErrorState, LoadingSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

type AvailabilityTone = 'idle' | 'balanced' | 'busy' | 'overloaded';

type StatusTone = 'submitted' | 'inreview' | 'assigned' | 'inprogress' | 'onhold' | 'resolved' | 'closed' | 'rejected';

const AVAILABILITY_LABEL: Record<TechnicianWorkloadBand, { label: string; tone: AvailabilityTone }> = {
  idle: { label: 'Idle', tone: 'idle' },
  balanced: { label: 'Balanced', tone: 'balanced' },
  busy: { label: 'Busy', tone: 'busy' },
  overloaded: { label: 'Overloaded', tone: 'overloaded' }
};

const PRIORITY_PILL_TONE: Record<PriorityCode, 'critical' | 'high' | 'medium' | 'low' | 'planned'> = {
  CRIT: 'critical',
  HIGH: 'high',
  MED: 'medium',
  LOW: 'low',
  PLAN: 'planned'
};

const STATUS_PILL_TONE: Record<RequestStatusCode, StatusTone> = {
  Submitted: 'submitted',
  InReview: 'inreview',
  Assigned: 'assigned',
  InProgress: 'inprogress',
  OnHold: 'onhold',
  Resolved: 'resolved',
  Closed: 'closed',
  Rejected: 'rejected'
};

export function ManagerTechnicianProfilePage() {
  const navigate = useNavigate();
  const { technicianId } = useParams();
  const query = useTechnicianProfile(technicianId);

  const handleBack = () => navigate('/manager/technicians');

  if (query.isLoading) {
    return (
      <section className="feature-page mgr-tech-profile manager-technician-profile-page">
        <ProfileHeading title="Technician Profile" onBack={handleBack} />
        <LoadingSkeleton lines={10} />
      </section>
    );
  }

  if (query.isError) {
    return (
      <section className="feature-page mgr-tech-profile manager-technician-profile-page">
        <ProfileHeading title="Technician Profile" onBack={handleBack} />
        <ErrorState
          action={
            <Button onClick={() => void query.refetch()} type="button">
              Retry
            </Button>
          }
          description="Technician profile could not be loaded."
          title="Unable to load technician"
        />
      </section>
    );
  }

  if (!query.data) {
    return (
      <section className="feature-page mgr-tech-profile manager-technician-profile-page">
        <ProfileHeading title="Technician Profile" onBack={handleBack} />
        <EmptyState
          description="The selected technician profile is not available."
          title="No technician data"
        />
      </section>
    );
  }

  const data = query.data;
  const availability = AVAILABILITY_LABEL[data.profile.workloadBand];
  const accountStatusTone = (data.profile.accountStatus ?? '').toLowerCase().replace(/\s+/g, '-');
  const avatarSrc = resolveApiAssetUrl(data.profile.avatarUrl);

  return (
    <section className="feature-page mgr-tech-profile manager-technician-profile-page">
      <ProfileHeading
        onBack={handleBack}
        title={`Technician Profile – ${data.profile.fullName}`}
      />

      <article aria-label="Technician summary" className="mgr-tech-profile__card">
        <span aria-hidden="true" className="mgr-tech-profile__avatar">
          {avatarSrc ? <img alt="" src={avatarSrc} /> : getInitials(data.profile.fullName)}
        </span>
        <div className="mgr-tech-profile__card-body">
          <header className="mgr-tech-profile__card-header">
            <h3 className="mgr-tech-profile__name">{data.profile.fullName}</h3>
            <p className="mgr-tech-profile__sub">
              Technician ID: {data.profile.username}
            </p>
          </header>

          <dl className="mgr-tech-profile__meta-grid">
            <div className="mgr-tech-profile__meta-item">
              <dt>Skill</dt>
              <dd>
                <span className="mgr-tech-profile__chip mgr-tech-profile__chip--skill">
                  —
                </span>
              </dd>
            </div>
            <div className="mgr-tech-profile__meta-item">
              <dt>Status</dt>
              <dd>
                <span
                  className={cn(
                    'mgr-tech-profile__chip',
                    `mgr-tech-profile__chip--account-${accountStatusTone || 'unknown'}`
                  )}
                >
                  {data.profile.accountStatus || '—'}
                </span>
              </dd>
            </div>
            <div className="mgr-tech-profile__meta-item">
              <dt>Availability</dt>
              <dd>
                <span
                  className={cn(
                    'mgr-tech-profile__chip',
                    `mgr-tech-profile__chip--availability-${availability.tone}`
                  )}
                >
                  {availability.label}
                </span>
              </dd>
            </div>
            <div className="mgr-tech-profile__meta-item">
              <dt>Phone</dt>
              <dd className="mgr-tech-profile__meta-value">
                {data.profile.phone ?? '—'}
              </dd>
            </div>
            <div className="mgr-tech-profile__meta-item mgr-tech-profile__meta-item--wide">
              <dt>Email</dt>
              <dd className="mgr-tech-profile__meta-value">{data.profile.email}</dd>
            </div>
          </dl>
        </div>
      </article>

      <section
        aria-label="Technician activity summary"
        className="mgr-tech-profile__stat-grid"
      >
        <StatTile title="Current Tasks" value={data.stats.activeAssignmentCount} />
        <StatTile
          title="Completed Tasks (This Month)"
          value={data.stats.completedLast30Days}
        />
        <StatTile
          title="Average Resolution Time"
          value={formatResolutionHours(data.stats.averageResolutionHours)}
        />
      </section>

      <section
        aria-labelledby="mgr-tech-profile-assignments-heading"
        className="mgr-tech-profile__assignments"
      >
        <header className="mgr-tech-profile__assignments-header">
          <h3
            className="mgr-tech-profile__assignments-title"
            id="mgr-tech-profile-assignments-heading"
          >
            Assigned Requests
          </h3>
        </header>
        <div className="mgr-tech-profile__panel">
          <div className="mgr-tech-profile__table-wrap">
            <table className="mgr-tech-profile__table">
              <thead>
                <tr>
                  <th scope="col">Ticket</th>
                  <th scope="col">Title</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Status</th>
                  <th scope="col">Due</th>
                  <th
                    className="mgr-tech-profile__action-col"
                    scope="col"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.activeAssignments.length === 0 ? (
                  <tr>
                    <td className="mgr-tech-profile__empty" colSpan={6}>
                      This technician has no active assignments.
                    </td>
                  </tr>
                ) : (
                  data.activeAssignments.map((item) => (
                    <AssignmentRow
                      assignment={item}
                      key={item.id}
                      onView={() => navigate(`/manager/requests/${item.id}`)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </section>
  );
}

interface ProfileHeadingProps {
  onBack: () => void;
  title: string;
}

function ProfileHeading({ onBack, title }: ProfileHeadingProps) {
  return (
    <header className="mgr-tech-profile__heading">
      <h2 className="mgr-tech-profile__title">{title}</h2>
      <button
        className="mgr-tech-profile__back"
        onClick={onBack}
        type="button"
      >
        <BackArrowIcon />
        <span>Back to Technicians</span>
      </button>
    </header>
  );
}

interface StatTileProps {
  title: string;
  value: string | number;
}

function StatTile({ title, value }: StatTileProps) {
  return (
    <article className="mgr-tech-profile__stat">
      <span className="mgr-tech-profile__stat-title">{title}</span>
      <strong className="mgr-tech-profile__stat-value">{value}</strong>
    </article>
  );
}

interface AssignmentRowProps {
  assignment: TechnicianAssignment;
  onView: () => void;
}

function AssignmentRow({ assignment, onView }: AssignmentRowProps) {
  return (
    <tr className={cn(assignment.isOverdue && 'mgr-tech-profile__row--overdue')}>
      <td className="mgr-tech-profile__cell-strong">{assignment.ticketNo}</td>
      <td className="mgr-tech-profile__cell-strong">{assignment.title}</td>
      <td>
        <PriorityPill
          code={assignment.priority?.code}
          label={assignment.priority?.name}
        />
      </td>
      <td>
        <StatusPill status={assignment.status} />
      </td>
      <td
        className={cn(
          'mgr-tech-profile__cell-muted',
          assignment.isOverdue && 'mgr-tech-profile__due--overdue'
        )}
      >
        {formatShortDate(assignment.dueAt)}
      </td>
      <td className="mgr-tech-profile__action-cell">
        <button
          className="mgr-tech-profile__row-button"
          onClick={onView}
          type="button"
        >
          View
        </button>
      </td>
    </tr>
  );
}

interface PriorityPillProps {
  code?: string;
  label?: string;
}

function PriorityPill({ code, label }: PriorityPillProps) {
  const safeCode =
    code && code in PRIORITY_DEFINITIONS ? (code as PriorityCode) : undefined;
  const tone = safeCode ? PRIORITY_PILL_TONE[safeCode] : 'planned';
  const text = label ?? (safeCode ? PRIORITY_DEFINITIONS[safeCode].label : 'Not set');

  return (
    <span
      className={cn(
        'mgr-tech-profile__priority-pill',
        `mgr-tech-profile__priority-pill--${tone}`
      )}
    >
      {text}
    </span>
  );
}

interface StatusPillProps {
  status: RequestStatusCode;
}

function StatusPill({ status }: StatusPillProps) {
  const tone = STATUS_PILL_TONE[status];

  return (
    <span
      className={cn(
        'mgr-tech-profile__status-pill',
        `mgr-tech-profile__status-pill--${tone}`
      )}
    >
      {REQUEST_STATUS_DEFINITIONS[status].label}
    </span>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }

  return ((parts[0]![0] ?? '') + (parts[parts.length - 1]![0] ?? '')).toUpperCase();
}

function formatResolutionHours(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '—';
  }

  return `${value.toFixed(1)} hours`;
}

function formatShortDate(value: string | undefined) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short' }).format(date);
}

function BackArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="16"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
      width="16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M15 6l-6 6 6 6" />
    </svg>
  );
}
