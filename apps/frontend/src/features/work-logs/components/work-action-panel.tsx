import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { ResolveModal } from './resolve-modal';
import { AddWorkLogModal } from './add-work-log-modal';
import { WorkActionDisabledBanner } from './work-action-disabled-banner';

interface WorkActionPanelProps {
  request: TechnicianTaskDetail;
  onActionComplete?: (message: string) => void;
}

export function WorkActionPanel({
  onActionComplete,
  request
}: WorkActionPanelProps) {
  const hasAnyWorkAction =
    request.permissions.canStartWork ||
    request.permissions.canPutOnHold ||
    request.permissions.canResumeWork ||
    request.permissions.canAddWorkLog ||
    request.permissions.canResolve;

  return (
    <div className="work-action-panel">
      <div className="work-action-panel__header">
        <div>
          <h2>Work Actions</h2>
          <p className="muted-text">
            Record technician progress and use only workflow actions enabled by the server.
          </p>
        </div>
        {request.permissions.canResolve ? (
          <ResolveModal
            onResolved={() => onActionComplete?.('Task marked as resolved.')}
            requestId={request.id}
            ticketNo={request.ticketNo}
          />
        ) : null}
      </div>

      {hasAnyWorkAction ? (
        <div className="work-action-panel__actions">
          {request.permissions.canStartWork ? (
            <AddWorkLogModal
              mode="start"
              onSaved={onActionComplete}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
          {request.permissions.canPutOnHold ? (
            <AddWorkLogModal
              mode="hold"
              onSaved={onActionComplete}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
          {request.permissions.canResumeWork ? (
            <AddWorkLogModal
              mode="resume"
              onSaved={onActionComplete}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
          {request.permissions.canAddWorkLog ? (
            <AddWorkLogModal
              mode="log"
              onSaved={onActionComplete}
              requestId={request.id}
              ticketNo={request.ticketNo}
            />
          ) : null}
        </div>
      ) : null}

      {!hasAnyWorkAction || !request.permissions.canResolve ? (
        <WorkActionDisabledBanner
          evidenceCount={request.evidence.length}
          status={request.status}
        />
      ) : null}
    </div>
  );
}
