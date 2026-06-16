import { useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { EvidenceGrid } from '@/features/attachments/components/evidence-grid';
import { EvidenceUploadForm } from '@/features/attachments/components/evidence-upload-form';
import { CommentThread } from '@/features/comments/components/comment-thread';
import { AttachmentGrid } from '@/features/requests/components/attachment-grid';
import { StatusHistoryTimeline } from '@/features/requests/components/status-history-timeline';
import { useMyTaskDetail } from '@/features/requests/hooks/use-my-task-detail';
import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { ResolveModal } from '@/features/work-logs/components/resolve-modal';
import { WorkActionPanel } from '@/features/work-logs/components/work-action-panel';
import { WorkLogTimeline } from '@/features/work-logs/components/work-log-timeline';
import { NotFoundPage } from '@/pages/errors/not-found-page';
import {
  PRIORITY_DEFINITIONS,
  type PriorityCode
} from '@/shared/constants/priorities';
import {
  REQUEST_STATUS_DEFINITIONS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { ApiClientError } from '@/shared/lib/api-client';
import { formatDateTime } from '@/shared/lib/format';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';

type StatusTone =
  | 'submitted'
  | 'inreview'
  | 'assigned'
  | 'inprogress'
  | 'onhold'
  | 'resolved'
  | 'closed'
  | 'rejected';

type PriorityTone = 'critical' | 'high' | 'medium' | 'low' | 'planned';

type ProgressStage = 'assigned' | 'inprogress' | 'completed';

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

const PRIORITY_PILL_TONE: Record<PriorityCode, PriorityTone> = {
  CRIT: 'critical',
  HIGH: 'high',
  MED: 'medium',
  LOW: 'low',
  PLAN: 'planned'
};

const STATUS_TO_PROGRESS: Record<RequestStatusCode, ProgressStage> = {
  Submitted: 'assigned',
  InReview: 'assigned',
  Assigned: 'assigned',
  InProgress: 'inprogress',
  OnHold: 'inprogress',
  Resolved: 'completed',
  Closed: 'completed',
  Rejected: 'completed'
};

const STATUS_BANNER_LABEL: Record<ProgressStage, string> = {
  assigned: 'You have been assigned to this task',
  inprogress: 'You are currently working on this task',
  completed: 'This task is closed for technician work'
};

export function TechnicianTaskDetailPage() {
  const { requestId } = useParams();
  const query = useMyTaskDetail(requestId);
  const request = query.data;
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const evidenceSectionRef = useRef<HTMLElement>(null);
  const commentSectionRef = useRef<HTMLDivElement>(null);

  if (query.isLoading) {
    return (
      <section className="feature-page tech-task-detail tech-task-detail--loading">
        <DetailHeading backLabel="Back to My Tasks" />
        <LoadingSkeleton lines={10} />
      </section>
    );
  }

  if (query.error instanceof ApiClientError && query.error.status === 403) {
    return <Navigate replace to="/403" />;
  }

  if (query.error instanceof ApiClientError && query.error.status === 404) {
    return <NotFoundPage />;
  }

  if (query.isError || !request) {
    return (
      <section className="feature-page tech-task-detail tech-task-detail--error">
        <DetailHeading backLabel="Back to My Tasks" />
        <ErrorState
          action={
            <Button onClick={() => void query.refetch()} type="button">
              Retry
            </Button>
          }
          description="The task detail could not be loaded."
          title="Unable to load task"
        />
      </section>
    );
  }

  const displayCategory = request.category ?? request.reportedCategory;
  const displayPriority = request.priority ?? request.reportedPriority;
  const priorityCode = resolvePriorityCode(displayPriority?.code);
  const priorityTone: PriorityTone = priorityCode
    ? PRIORITY_PILL_TONE[priorityCode]
    : 'planned';
  const priorityLabel =
    displayPriority?.name ??
    (priorityCode ? PRIORITY_DEFINITIONS[priorityCode].label : 'Not set');
  const isHighOrCritical = priorityCode === 'CRIT' || priorityCode === 'HIGH';

  const statusTone = STATUS_PILL_TONE[request.status];
  const progressStage = STATUS_TO_PROGRESS[request.status];

  function scrollToSection(target: HTMLElement | null) {
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <section className="feature-page tech-task-detail">
      {successMessage ? (
        <div className="tech-task-detail__success">{successMessage}</div>
      ) : null}

      <DetailHeading
        backLabel="Back to My Tasks"
        ticketNo={request.ticketNo}
        title={request.title}
      />

      <div className="tech-task-detail__hero">
        <p className="tech-task-detail__ticket-id">Task ID: {request.ticketNo}</p>
        <h1 className="tech-task-detail__title">{request.title}</h1>
        <div className="tech-task-detail__chips">
          <StatusPill status={request.status} tone={statusTone} />
          <PriorityPill code={priorityCode} label={priorityLabel} tone={priorityTone} />
        </div>
      </div>

      <div className="tech-task-detail__grid">
        <div className="tech-task-detail__col tech-task-detail__col--main">
          <section
            aria-labelledby="tech-task-detail-info"
            className="tech-task-detail__panel tech-task-detail__panel--info"
          >
            <header className="tech-task-detail__panel-header">
              <h2
                className="tech-task-detail__panel-title"
                id="tech-task-detail-info"
              >
                <PanelIcon name="info" />
                Task Information
              </h2>
            </header>

            <dl className="tech-task-detail__meta-grid">
              <MetaItem
                icon="location"
                label="Location"
                value={request.location.name}
              />
              <MetaItem
                icon="calendar"
                label="Due Date"
                value={
                  request.dueAt ? formatDateTime(request.dueAt) : 'Not set'
                }
              />
              <MetaItem
                icon="user"
                label="Assigned By"
                value={`${request.activeAssignment.assignedBy.fullName} (Manager)`}
              />
              <MetaItem
                icon="calendar"
                label="Created Date"
                value={formatDateTime(request.createdAt)}
              />
              <MetaItem
                icon="tag"
                label="Category"
                value={displayCategory?.name ?? 'Uncategorized'}
              />
              <MetaItem
                icon="user"
                label="Reported By"
                value={request.requester.fullName}
              />
            </dl>

            <div className="tech-task-detail__description">
              <p className="tech-task-detail__description-label">
                <PanelIcon name="text" />
                Description
              </p>
              <p className="tech-task-detail__description-body">
                {request.description ?? 'No description provided.'}
              </p>
            </div>

            <div className="tech-task-detail__attachments">
              <p className="tech-task-detail__attachments-label">
                <PanelIcon name="attachment" />
                Initial Attachments
              </p>
              <AttachmentGrid attachments={request.attachments} />
            </div>
          </section>

          <section
            aria-labelledby="tech-task-detail-activity"
            className="tech-task-detail__panel tech-task-detail__panel--activity"
          >
            <header className="tech-task-detail__panel-header">
              <h2
                className="tech-task-detail__panel-title"
                id="tech-task-detail-activity"
              >
                <PanelIcon name="activity" />
                Activity & Comments
              </h2>
            </header>

            <div className="tech-task-detail__activity-block">
              <h3 className="tech-task-detail__activity-subtitle">Status History</h3>
              <StatusHistoryTimeline items={request.statusHistory} />
            </div>

            <div className="tech-task-detail__activity-block">
              <h3 className="tech-task-detail__activity-subtitle">Work Logs</h3>
              <WorkLogTimeline items={request.workLogs} />
            </div>

            <div
              className="tech-task-detail__activity-block"
              ref={commentSectionRef}
            >
              <h3 className="tech-task-detail__activity-subtitle">Comments</h3>
              <CommentThread requestId={request.id} />
            </div>
          </section>
        </div>

        <aside className="tech-task-detail__col tech-task-detail__col--side">
          <section
            aria-labelledby="tech-task-detail-status"
            className="tech-task-detail__panel tech-task-detail__panel--status"
          >
            <header className="tech-task-detail__status-header">
              <h2
                className="tech-task-detail__panel-title tech-task-detail__panel-title--plain"
                id="tech-task-detail-status"
              >
                Current Status
              </h2>
              <p className="tech-task-detail__status-sub">
                {STATUS_BANNER_LABEL[progressStage]}
              </p>
            </header>

            <ProgressTrack stage={progressStage} />

            <div className="tech-task-detail__quick-actions">
              <button
                className="tech-task-detail__quick-button"
                onClick={() => scrollToSection(evidenceSectionRef.current)}
                type="button"
              >
                <QuickActionIcon name="camera" />
                <span>Upload Evidence</span>
              </button>
              <button
                className="tech-task-detail__quick-button"
                onClick={() => scrollToSection(commentSectionRef.current)}
                type="button"
              >
                <QuickActionIcon name="comment" />
                <span>Add Comment</span>
              </button>
              {request.permissions.canResolve ? (
                <ResolveActionButton
                  request={request}
                  onResolved={() =>
                    setSuccessMessage('Task marked as resolved.')
                  }
                />
              ) : (
                <button
                  aria-disabled="true"
                  className="tech-task-detail__quick-button tech-task-detail__quick-button--primary tech-task-detail__quick-button--disabled"
                  disabled
                  type="button"
                >
                  <QuickActionIcon name="check" />
                  <span>Mark as Completed</span>
                </button>
              )}
            </div>
          </section>

          {isHighOrCritical ? (
            <aside
              aria-label="High priority warning"
              className="tech-task-detail__warning"
            >
              <span aria-hidden="true" className="tech-task-detail__warning-icon">
                <WarningIcon />
              </span>
              <div>
                <strong>{priorityLabel} Priority Task</strong>
                <p>
                  Coordinate with your manager and follow the SLA so this task is
                  resolved as soon as possible.
                </p>
              </div>
            </aside>
          ) : null}
        </aside>
      </div>

      <section
        aria-labelledby="tech-task-detail-assignment"
        className="tech-task-detail__panel tech-task-detail__panel--assignment"
      >
        <header className="tech-task-detail__panel-header">
          <h2
            className="tech-task-detail__panel-title"
            id="tech-task-detail-assignment"
          >
            <PanelIcon name="user" />
            Active Assignment
          </h2>
          <span className="tech-task-detail__pill tech-task-detail__pill--success">
            Active
          </span>
        </header>

        <dl className="tech-task-detail__assign-grid">
          <MetaItem
            icon="user"
            label="Assigned to"
            value={request.activeAssignment.technician.fullName}
          />
          <MetaItem
            icon="user"
            label="Assigned by"
            value={request.activeAssignment.assignedBy.fullName}
          />
          <MetaItem
            icon="calendar"
            label="Assigned at"
            value={formatDateTime(request.activeAssignment.assignedAt)}
          />
        </dl>

        {request.activeAssignment.assignmentNote ? (
          <div className="tech-task-detail__description">
            <p className="tech-task-detail__description-label">
              <PanelIcon name="text" />
              Assignment note
            </p>
            <p className="tech-task-detail__description-body">
              {request.activeAssignment.assignmentNote}
            </p>
          </div>
        ) : null}
      </section>

      <section
        aria-labelledby="tech-task-detail-actions"
        className="tech-task-detail__panel"
      >
        <header className="tech-task-detail__panel-header">
          <h2
            className="tech-task-detail__panel-title"
            id="tech-task-detail-actions"
          >
            <PanelIcon name="wrench" />
            Work Actions
          </h2>
        </header>
        <WorkActionPanel
          onActionComplete={(message) => setSuccessMessage(message)}
          request={request}
        />
      </section>

      <section
        aria-labelledby="tech-task-detail-evidence"
        className="tech-task-detail__panel tech-task-detail__panel--evidence"
        ref={evidenceSectionRef}
      >
        <header className="tech-task-detail__panel-header">
          <div>
            <h2
              className="tech-task-detail__panel-title"
              id="tech-task-detail-evidence"
            >
              <PanelIcon name="camera" />
              Technician Evidence
            </h2>
            <p className="tech-task-detail__panel-sub">
              Upload before, after, or supporting images before resolving.
            </p>
          </div>
          <span
            className={
              request.evidence.length > 0
                ? 'tech-task-detail__pill tech-task-detail__pill--success'
                : 'tech-task-detail__pill tech-task-detail__pill--warning'
            }
          >
            {request.evidence.length} evidence
          </span>
        </header>

        <EvidenceUploadForm
          disabled={!request.permissions.canUploadEvidence}
          onUploaded={() => setSuccessMessage('Evidence uploaded.')}
          requestId={request.id}
        />
        <EvidenceGrid attachments={request.evidence} />
      </section>
    </section>
  );
}

interface DetailHeadingProps {
  backLabel: string;
  ticketNo?: string;
  title?: string;
}

function DetailHeading({ backLabel, ticketNo, title }: DetailHeadingProps) {
  return (
    <header className="tech-task-detail__breadcrumb">
      <Link
        aria-label={backLabel}
        className="tech-task-detail__back-link"
        to="/technician/assignments"
      >
        <ArrowLeftIcon />
        <span>My Tasks</span>
      </Link>
      {ticketNo ? (
        <>
          <span aria-hidden="true" className="tech-task-detail__crumb-sep">
            ›
          </span>
          <span className="tech-task-detail__crumb-current">{ticketNo}</span>
        </>
      ) : null}
      {title ? (
        <span className="tech-task-detail__crumb-title" title={title}>
          {title}
        </span>
      ) : null}
    </header>
  );
}

interface MetaItemProps {
  icon: PanelIconName;
  label: string;
  value: string;
}

function MetaItem({ icon, label, value }: MetaItemProps) {
  return (
    <div className="tech-task-detail__meta-item">
      <dt className="tech-task-detail__meta-label">
        <PanelIcon name={icon} />
        {label}
      </dt>
      <dd className="tech-task-detail__meta-value">{value}</dd>
    </div>
  );
}

interface StatusPillProps {
  status: RequestStatusCode;
  tone: StatusTone;
}

function StatusPill({ status, tone }: StatusPillProps) {
  return (
    <span
      className={`tech-task-detail__chip tech-task-detail__chip--status tech-task-detail__chip--status-${tone}`}
    >
      <ChipDot tone={tone} />
      {REQUEST_STATUS_DEFINITIONS[status].label}
    </span>
  );
}

interface PriorityPillProps {
  code: PriorityCode | null;
  label: string;
  tone: PriorityTone;
}

function PriorityPill({ code, label, tone }: PriorityPillProps) {
  const showFlame = code === 'CRIT' || code === 'HIGH';

  return (
    <span
      className={`tech-task-detail__chip tech-task-detail__chip--priority tech-task-detail__chip--priority-${tone}`}
    >
      {showFlame ? <FlameIcon /> : <ChipDot tone={tone} />}
      {label} Priority
    </span>
  );
}

interface ProgressTrackProps {
  stage: ProgressStage;
}

function ProgressTrack({ stage }: ProgressTrackProps) {
  const filledRatio = stage === 'assigned' ? 0.5 : stage === 'inprogress' ? 0.75 : 1;

  return (
    <div className="tech-task-detail__progress" role="presentation">
      <div className="tech-task-detail__progress-track">
        <div
          className="tech-task-detail__progress-fill"
          style={{ width: `${filledRatio * 100}%` }}
        />
      </div>
      <div className="tech-task-detail__progress-labels">
        <span
          className={
            stage !== 'completed'
              ? 'tech-task-detail__progress-label tech-task-detail__progress-label--active'
              : 'tech-task-detail__progress-label'
          }
        >
          Assigned
        </span>
        <span
          className={
            stage === 'completed'
              ? 'tech-task-detail__progress-label tech-task-detail__progress-label--active'
              : 'tech-task-detail__progress-label'
          }
        >
          Completed
        </span>
      </div>
    </div>
  );
}

interface ResolveActionButtonProps {
  request: TechnicianTaskDetail;
  onResolved: () => void;
}

function ResolveActionButton({ request, onResolved }: ResolveActionButtonProps) {
  return (
    <div className="tech-task-detail__resolve-slot">
      <ResolveModal
        onResolved={onResolved}
        requestId={request.id}
        ticketNo={request.ticketNo}
      />
    </div>
  );
}

function resolvePriorityCode(code?: string): PriorityCode | null {
  if (code && code in PRIORITY_DEFINITIONS) {
    return code as PriorityCode;
  }

  return null;
}

type PanelIconName =
  | 'info'
  | 'location'
  | 'calendar'
  | 'user'
  | 'tag'
  | 'text'
  | 'attachment'
  | 'camera'
  | 'activity'
  | 'wrench';

function PanelIcon({ name }: { name: PanelIconName }) {
  const props = {
    'aria-hidden': true,
    fill: 'none' as const,
    height: 16,
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeWidth: 1.6,
    viewBox: '0 0 24 24',
    width: 16,
    xmlns: 'http://www.w3.org/2000/svg'
  };

  switch (name) {
    case 'info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v.01" />
          <path d="M11 12h1v4h1" />
        </svg>
      );
    case 'location':
      return (
        <svg {...props}>
          <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 9h18" />
          <path d="M8 3v4" />
          <path d="M16 3v4" />
        </svg>
      );
    case 'user':
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'tag':
      return (
        <svg {...props}>
          <path d="M3 3h7l11 11-7 7L3 10z" />
          <circle cx="7.5" cy="7.5" r="1" />
        </svg>
      );
    case 'text':
      return (
        <svg {...props}>
          <path d="M4 6h16" />
          <path d="M4 12h12" />
          <path d="M4 18h16" />
        </svg>
      );
    case 'attachment':
      return (
        <svg {...props}>
          <path d="M21 11.5l-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 1 1 5 5l-9 9a2 2 0 1 1-3-3l8-8" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...props}>
          <path d="M3 8h3l2-3h8l2 3h3v11H3z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    case 'activity':
      return (
        <svg {...props}>
          <path d="M3 12h4l3-7 4 14 3-7h4" />
        </svg>
      );
    case 'wrench':
      return (
        <svg {...props}>
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z" />
        </svg>
      );
  }
}

function QuickActionIcon({ name }: { name: 'camera' | 'comment' | 'check' }) {
  const props = {
    'aria-hidden': true,
    fill: 'none' as const,
    height: 16,
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeWidth: 1.6,
    viewBox: '0 0 24 24',
    width: 16,
    xmlns: 'http://www.w3.org/2000/svg'
  };

  if (name === 'camera') {
    return (
      <svg {...props}>
        <path d="M3 8h3l2-3h8l2 3h3v11H3z" />
        <circle cx="12" cy="13" r="3.5" />
      </svg>
    );
  }

  if (name === 'comment') {
    return (
      <svg {...props}>
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l3 3 5-6.5" />
    </svg>
  );
}

function ChipDot({ tone }: { tone: StatusTone | PriorityTone }) {
  return (
    <span
      aria-hidden="true"
      className={`tech-task-detail__chip-dot tech-task-detail__chip-dot--${tone}`}
    />
  );
}

function FlameIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height="14"
      viewBox="0 0 24 24"
      width="14"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4-.5 2 1 3 2 3 0-3 2-6 1-10z" />
    </svg>
  );
}

function ArrowLeftIcon() {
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

function WarningIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      width="20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 3l10 18H2L12 3z" />
      <path d="M12 10v5" />
      <path d="M12 18v.01" />
    </svg>
  );
}

