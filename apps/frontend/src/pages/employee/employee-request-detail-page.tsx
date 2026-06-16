import { Link, useLocation, useParams } from 'react-router-dom';

import { CommentThread } from '@/features/comments/components/comment-thread';
import { AttachmentGrid } from '@/features/requests/components/attachment-grid';
import { StatusHistoryTimeline } from '@/features/requests/components/status-history-timeline';
import { useMyRequestDetail } from '@/features/requests/hooks/use-my-request-detail';
import { ApiClientError } from '@/shared/lib/api-client';
import { formatDateTime } from '@/shared/lib/format';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';
import { StatusBadge } from '@/shared/ui/status-badge';
import { NotFoundPage } from '@/pages/errors/not-found-page';

interface DetailLocationState {
  successMessage?: string;
}

export function EmployeeRequestDetailPage() {
  const { requestId } = useParams();
  const location = useLocation();
  const query = useMyRequestDetail(requestId);
  const request = query.data;
  const successMessage = (location.state as DetailLocationState | null)
    ?.successMessage;

  if (query.isLoading) {
    return <LoadingSkeleton lines={8} />;
  }

  if (
    query.error instanceof ApiClientError &&
    query.error.status === 404
  ) {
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
        description="The request detail could not be loaded."
        title="Unable to load request"
      />
    );
  }

  return (
    <section className="feature-page request-detail-page">
      {successMessage ? (
        <div className="success-panel">{successMessage}</div>
      ) : null}

      <div className="feature-page__header">
        <div>
          <p className="eyebrow">technical request processing progress</p>
          <h2>{request.ticketNo}</h2>
          <p>{request.title}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <div className="request-detail-grid">
        <section className="surface-card request-summary-card">
          <h3>{request.title}</h3>
          <p className="surface-card__label">
            {request.reportedCategory?.name ?? 'Uncategorized'}
          </p>
          <div className="request-description-box">
            <span>Detailed description</span>
            <p>{request.description ?? 'No description provided.'}</p>
          </div>
          <div className="detail-grid">
            <InfoBlock label="Requester" value={request.requester.fullName} />
            <InfoBlock label="Location" value={request.location.name} />
            <InfoBlock
              label="Priority"
              value={request.reportedPriority?.name ?? 'Not provided'}
            />
            <InfoBlock label="Created" value={formatDateTime(request.createdAt)} />
          </div>
        </section>

        <aside className="request-side-panel">
          <section className="surface-card">
            <p className="eyebrow">comments</p>
            <CommentThread requestId={request.id} />
          </section>
          <section className="surface-card">
            <p className="eyebrow">attachments</p>
            <AttachmentGrid attachments={request.attachments} />
          </section>
        </aside>
      </div>

      <section className="surface-card">
        <p className="eyebrow">timeline</p>
        <StatusHistoryTimeline items={request.statusHistory} />
      </section>

      <div className="detail-actions">
        <Link className="text-link" to="/employee/requests">
          Back to list
        </Link>
      </div>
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
