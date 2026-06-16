import { KeyboardEvent } from 'react';

import type { TechnicianTaskListItem } from '@/features/requests/types/request.types';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import { PriorityChip } from '@/shared/ui/priority-chip';
import { StatusBadge } from '@/shared/ui/status-badge';

interface TechnicianTaskTableProps {
  items: TechnicianTaskListItem[];
  onOpen: (id: string) => void;
}

export function TechnicianTaskTable({ items, onOpen }: TechnicianTaskTableProps) {
  return (
    <div className="data-table-wrap technician-task-table-wrap">
      <table className="data-table technician-task-table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Title</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Due Date</th>
            <th>Assigned At</th>
            <th>Location</th>
            <th>Requester</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              onClick={() => onOpen(item.id)}
              onKeyDown={(event: KeyboardEvent<HTMLTableRowElement>) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpen(item.id);
                }
              }}
              tabIndex={0}
            >
              <td>
                <strong>{item.ticketNo}</strong>
              </td>
              <td>{item.title}</td>
              <td>
                <PriorityChip
                  code={item.priority?.code ?? item.reportedPriority?.code ?? 'PLAN'}
                  label={item.priority?.name ?? item.reportedPriority?.name ?? 'Not set'}
                />
              </td>
              <td>
                <StatusBadge status={item.status} />
              </td>
              <td>{item.dueAt ? formatDateTime(item.dueAt) : '-'}</td>
              <td>{formatDateTime(item.activeAssignment.assignedAt)}</td>
              <td>{item.location.name}</td>
              <td>{item.requester.fullName}</td>
              <td>
                <Button
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(item.id);
                  }}
                  type="button"
                  variant="ghost"
                >
                  View
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
