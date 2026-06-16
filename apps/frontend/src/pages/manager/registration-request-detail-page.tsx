import { Link, useParams } from 'react-router-dom';

import { ApproveAction } from '@/features/registration/components/approve-action';
import { RegistrationStatusBadge } from '@/features/registration/components/registration-status-badge';
import { RejectModal } from '@/features/registration/components/reject-modal';
import { useRegistrationDetail } from '@/features/registration/hooks/use-registration-detail';
import { getRoleLabel } from '@/shared/constants/roles';
import { formatDateTime } from '@/shared/lib/date';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';

export function RegistrationRequestDetailPage() {
  const { id } = useParams();
  const query = useRegistrationDetail(id);
  const request = query.data;

  if (query.isLoading) {
    return <LoadingSkeleton lines={8} />;
  }

  if (query.isError || !request) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void query.refetch()} type="button">
            Retry
          </Button>
        }
        description="The registration request detail could not be loaded."
        title="Unable to load request"
      />
    );
  }

  return (
    <section className="feature-page">
      <div className="feature-page__header">
        <div>
          <p className="eyebrow">registration request</p>
          <h2>{request.fullName}</h2>
          <p>{request.email}</p>
        </div>
        <RegistrationStatusBadge status={request.status} />
      </div>

      <div className="detail-grid">
        <InfoBlock label="Username" value={request.username} />
        <InfoBlock
          label="Requested role"
          value={getRoleLabel(request.requestedRole)}
        />
        <InfoBlock label="Phone" value={request.phone ?? 'Not provided'} />
        <InfoBlock
          label="Department"
          value={request.department ?? 'Not provided'}
        />
        <InfoBlock label="Created" value={formatDateTime(request.createdAt)} />
        <InfoBlock
          label="Reviewed"
          value={request.reviewedAt ? formatDateTime(request.reviewedAt) : '-'}
        />
      </div>

      {request.reviewedBy ? (
        <div className="surface-card">
          <p className="surface-card__label">Reviewed by</p>
          <h3>{request.reviewedBy.fullName}</h3>
          <p>{request.reviewedBy.username}</p>
        </div>
      ) : null}

      {request.rejectionReason ? (
        <div className="surface-card surface-card--danger">
          <p className="surface-card__label">Rejection reason</p>
          <p>{request.rejectionReason}</p>
        </div>
      ) : null}

      <div className="detail-actions">
        <Link className="text-link" to="/manager/registration-requests">
          Back to requests
        </Link>
        {request.status === 'PendingApproval' ? (
          <>
            <ApproveAction id={request.id} username={request.username} />
            <RejectModal id={request.id} username={request.username} />
          </>
        ) : null}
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
