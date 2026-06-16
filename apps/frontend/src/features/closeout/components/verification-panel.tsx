import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { getStatusLabel } from '@/shared/constants/request-statuses';
import { CloseModal } from './close-modal';
import { ReopenModal } from './reopen-modal';

interface VerificationPanelProps {
  request: ManagerRequestDetail;
  onActionComplete?: (message: string) => void;
}

export function VerificationPanel({
  onActionComplete,
  request
}: VerificationPanelProps) {
  const hasCloseoutAction =
    request.permissions.canClose || request.permissions.canReopen;

  return (
    <div className="verification-panel">
      <div className="verification-panel__header">
        <div>
          <h2>Verification</h2>
          <p className="muted-text">
            Review resolved work and use only server-enabled closeout actions.
          </p>
        </div>
        <div className="verification-panel__actions">
          {request.permissions.canReopen ? (
            <ReopenModal
              currentStatus={request.status}
              onReopened={onActionComplete}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
          {request.permissions.canClose ? (
            <CloseModal
              onClosed={() => onActionComplete?.('Request closed.')}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
        </div>
      </div>

      {hasCloseoutAction ? (
        <div className="verification-panel__summary">
          <span>Current status</span>
          <strong>{getStatusLabel(request.status)}</strong>
        </div>
      ) : (
        <div className="disabled-panel">
          No verification action is available while this request is{' '}
          {getStatusLabel(request.status)}.
        </div>
      )}
    </div>
  );
}
