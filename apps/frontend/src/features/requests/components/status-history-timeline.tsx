import { StatusBadge } from '@/shared/ui/status-badge';
import { formatDateTime } from '@/shared/lib/format';

import type { RequestStatusHistory } from '../types/request.types';

interface StatusHistoryTimelineProps {
  items: RequestStatusHistory[];
}

export function StatusHistoryTimeline({ items }: StatusHistoryTimelineProps) {
  if (items.length === 0) {
    return <p className="muted-text">No status history is available.</p>;
  }

  return (
    <ol className="request-timeline">
      {items.map((item) => (
        <li key={item.id}>
          <div className="request-timeline__marker" aria-hidden="true" />
          <div>
            <StatusBadge status={item.toStatus} />
            <p>
              {item.note ?? 'Status updated'} by{' '}
              <strong>{item.changedByUser.fullName}</strong>
            </p>
            <span>{formatDateTime(item.changedAt)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
