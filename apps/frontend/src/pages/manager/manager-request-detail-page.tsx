import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';

import { AssignmentHistoryPanel } from '@/features/assignments/components/assignment-history-panel';
import { AssignPanel } from '@/features/assignments/components/assign-panel';
import { ReassignModal } from '@/features/assignments/components/reassign-modal';
import { CommentThread } from '@/features/comments/components/comment-thread';
import { VerificationPanel } from '@/features/closeout/components/verification-panel';
import { AttachmentGrid } from '@/features/requests/components/attachment-grid';
import { StatusHistoryTimeline } from '@/features/requests/components/status-history-timeline';
import { useManagerRequestDetail } from '@/features/requests/hooks/use-manager-request-detail';
import { RejectModal } from '@/features/triage/components/reject-modal';
import { TriagePanel } from '@/features/triage/components/triage-panel';
import { ApiClientError } from '@/shared/lib/api-client';
import { formatDateTime } from '@/shared/lib/format';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';
import { PriorityChip } from '@/shared/ui/priority-chip';
import { StatusBadge } from '@/shared/ui/status-badge';
import { NotFoundPage } from '@/pages/errors/not-found-page';

export function ManagerRequestDetailPage() {
  const { requestId } = useParams();
  const query = useManagerRequestDetail(requestId);
  const request = query.data;
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (query.isLoading) {
    return <LoadingSkeleton lines={10} />;
  }

  if (query.error instanceof ApiClientError && query.error.status === 404) {
    return <NotFoundPage />;
  }

  if (query.isError || !request) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void query.refetch()} type="button">
            Retry
          </Button>
        }
        description="The manager request detail could not be loaded."
        title="Unable to load request"
      />
    );
  }

  const displayCategory = request.category ?? request.reportedCategory;
  const displayPriority = request.priority ?? request.reportedPriority;

  return (
    <section className="feature-page manager-detail-page">
      {successMessage ? (
        <div className="success-panel">{successMessage}</div>
      ) : null}

      <div className="detail-actions">
        <Link className="text-link" to="/manager/queue">
          Back to Request Queue
        </Link>
      </div>

      <section className="surface-card manager-request-info">
        <div className="manager-card-heading">
          <h2>Request Information</h2>
          <StatusBadge status={request.status} />
        </div>
        <div className="manager-info-grid">
          <InfoBlock label="Ticket ID" value={request.ticketNo} />
          <InfoBlock label="Title" value={request.title} />
          <InfoBlock
            label="Category"
            value={displayCategory?.name ?? 'Uncategorized'}
          />
          <InfoBlock label="Location" value={request.location.name} />
          <InfoBlock label="Reported by" value={request.requester.fullName} />
          <InfoBlock label="Created Date" value={formatDateTime(request.createdAt)} />
          <InfoBlock
            label="Due Date"
            value={request.dueAt ? formatDateTime(request.dueAt) : 'Not set'}
          />
          <div className="info-block">
            <span>Priority</span>
            <PriorityChip
              code={displayPriority?.code ?? 'PLAN'}
              label={displayPriority?.name ?? 'Not set'}
            />
          </div>
        </div>
        <div className="request-description-box">
          <span>Description</span>
          <p>{request.description ?? 'No description provided.'}</p>
        </div>
        <div>
          <p className="eyebrow">attachments</p>
          <AttachmentGrid attachments={request.attachments} />
        </div>
      </section>

      <section className="surface-card">
        <div className="manager-card-heading">
          <h2>Triage</h2>
          {request.permissions.canReject ? (
            <RejectModal
              onRejected={() => setSuccessMessage('Request rejected.')}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
        </div>
        <TriagePanel
          onTriaged={() => setSuccessMessage('Request moved to In Review.')}
          request={request}
        />
      </section>

      <section className="surface-card assignment-card">
        <div className="manager-card-heading">
          <div>
            <h2>Assignment</h2>
            {request.activeAssignment ? (
              <p className="muted-text">
                Assigned to {request.activeAssignment.technician.fullName}.
              </p>
            ) : null}
          </div>
          {request.permissions.canReassign && request.activeAssignment ? (
            <ReassignModal
              activeTechnicianId={request.activeAssignment.technician.id}
              onReassigned={() => setSuccessMessage('Request reassigned.')}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
        </div>
        <AssignPanel
          onAssigned={(technicianName) =>
            setSuccessMessage(`Request assigned to ${technicianName}.`)
          }
          request={request}
        />
        <div className="assignment-history-panel">
          <p className="eyebrow">assignment history</p>
          <AssignmentHistoryPanel history={request.assignmentHistory} />
        </div>
      </section>

      <section className="surface-card">
        <VerificationPanel
          onActionComplete={setSuccessMessage}
          request={request}
        />
      </section>

      <section className="surface-card">
        <p className="eyebrow">timeline</p>
        <StatusHistoryTimeline items={request.statusHistory} />
      </section>

      <section className="surface-card">
        <p className="eyebrow">comments</p>
        <CommentThread requestId={request.id} />
      </section>
    </section>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="info-block">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
