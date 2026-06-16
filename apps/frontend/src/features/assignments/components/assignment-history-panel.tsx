import type { AssignmentSummary } from '@/features/requests/types/request.types';
import { formatDateTime } from '@/shared/lib/format';
import { Badge } from '@/shared/ui';

interface AssignmentHistoryPanelProps {
  history: AssignmentSummary[];
}

export function AssignmentHistoryPanel({ history }: AssignmentHistoryPanelProps) {
  if (history.length === 0) {
    return (
      <div className="disabled-panel">
        No assignments yet.
      </div>
    );
  }

  return (
    <ol className="assignment-history">
      {history.map((assignment) => (
        <li key={assignment.id}>
          <div className="assignment-history__marker" aria-hidden="true" />
          <div className="assignment-history__body">
            <div className="assignment-history__header">
              <strong>{assignment.technician.fullName}</strong>
              <Badge variant={assignment.isActive ? 'success' : 'neutral'}>
                {assignment.isActive ? 'Active' : 'Closed'}
              </Badge>
            </div>
            <p>
              Assigned by {assignment.assignedBy.fullName} on{' '}
              {formatDateTime(assignment.assignedAt)}.
            </p>
            {assignment.assignmentNote ? (
              <p className="muted-text">Note: {assignment.assignmentNote}</p>
            ) : null}
            {!assignment.isActive && assignment.unassignedAt ? (
              <p className="muted-text">
                Unassigned on {formatDateTime(assignment.unassignedAt)}
                {assignment.unassignedBy
                  ? ` by ${assignment.unassignedBy.fullName}`
                  : ''}
                {assignment.unassignmentReason
                  ? `. Reason: ${assignment.unassignmentReason}`
                  : ''}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
