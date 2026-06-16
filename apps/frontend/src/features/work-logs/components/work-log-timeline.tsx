import type { WorkLogEntry } from '@/features/requests/types/request.types';
import { formatDateTime } from '@/shared/lib/format';

interface WorkLogTimelineProps {
  items: WorkLogEntry[];
}

export function WorkLogTimeline({ items }: WorkLogTimelineProps) {
  if (items.length === 0) {
    return <p className="muted-text">No technician work logs yet.</p>;
  }

  return (
    <ol className="work-log-timeline">
      {items.map((item) => (
        <li key={item.id}>
          <div className="work-log-timeline__marker" aria-hidden="true" />
          <div className="work-log-timeline__body">
            <div className="work-log-timeline__header">
              <strong>{item.loggedByUser.fullName}</strong>
              <span>{formatDateTime(item.loggedAt)}</span>
            </div>
            <p>{item.logNote}</p>
            {item.timeSpentMinutes > 0 ? (
              <small>{item.timeSpentMinutes} minutes logged</small>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
