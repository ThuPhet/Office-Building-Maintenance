import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { TechnicianTaskTable } from '@/features/assignments/components/technician-task-table';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import { useMyTasks } from '@/features/requests/hooks/use-my-tasks';
import type { RequestStatusCode } from '@/shared/constants/request-statuses';
import {
  REQUEST_STATUS,
  REQUEST_STATUS_DEFINITIONS
} from '@/shared/constants/request-statuses';
import { Button, EmptyState, ErrorState, LoadingSkeleton, Select } from '@/shared/ui';

const statusFilters: Array<{ label: string; value: RequestStatusCode | '' }> = [
  { label: 'All Active', value: '' },
  {
    label: REQUEST_STATUS_DEFINITIONS.Assigned.label,
    value: REQUEST_STATUS.Assigned
  },
  {
    label: REQUEST_STATUS_DEFINITIONS.InProgress.label,
    value: REQUEST_STATUS.InProgress
  },
  {
    label: REQUEST_STATUS_DEFINITIONS.OnHold.label,
    value: REQUEST_STATUS.OnHold
  },
  {
    label: REQUEST_STATUS_DEFINITIONS.Resolved.label,
    value: REQUEST_STATUS.Resolved
  }
];

export function TechnicianTasksPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<RequestStatusCode | ''>('');
  const [priorityId, setPriorityId] = useState('');
  const [page, setPage] = useState(1);
  const prioritiesQuery = usePriorities();
  const query = useMyTasks({
    status: status || undefined,
    priorityId: priorityId ? Number(priorityId) : undefined,
    page,
    pageSize: 10
  });

  const priorityOptions = [
    { label: 'Priority: All', value: '' },
    ...(prioritiesQuery.data ?? []).map((priority) => ({
      label: `Priority: ${priority.name}`,
      value: priority.id
    }))
  ];

  function openTask(id: string) {
    navigate(`/technician/assignments/${id}`);
  }

  return (
    <section className="feature-page technician-tasks-page">
      <div className="feature-page__header">
        <div>
          <h2>My Tasks</h2>
          <p>Review active assignments and inspect request details.</p>
        </div>
      </div>

      <div className="filter-bar technician-filter-bar">
        <div className="segmented-control technician-status-tabs" aria-label="Task status">
          {statusFilters.map((nextStatus) => (
            <button
              className={nextStatus.value === status ? 'is-active' : ''}
              key={nextStatus.label}
              onClick={() => {
                setStatus(nextStatus.value);
                setPage(1);
              }}
              type="button"
            >
              {nextStatus.label}
            </button>
          ))}
        </div>
        <Select
          aria-label="Priority filter"
          onChange={(event) => {
            setPriorityId(event.target.value);
            setPage(1);
          }}
          options={priorityOptions}
          value={priorityId}
        />
      </div>

      {query.isLoading ? (
        <LoadingSkeleton lines={8} />
      ) : query.isError ? (
        <ErrorState
          action={
            <Button onClick={() => void query.refetch()} type="button">
              Retry
            </Button>
          }
          description="Your assigned tasks could not be loaded."
          title="Unable to load tasks"
        />
      ) : query.data?.items.length ? (
        <>
          <TechnicianTaskTable items={query.data.items} onOpen={openTask} />
          <div className="pagination-bar technician-pagination">
            <span>
              Showing {query.data.items.length} of {query.data.meta.total} tasks.
            </span>
            <div>
              <Button
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
                variant="ghost"
              >
                Previous
              </Button>
              <span className="pagination-page">{query.data.meta.page}</span>
              <Button
                disabled={page >= query.data.meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
                type="button"
                variant="ghost"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          description="No assigned request matches the current filters."
          title="No tasks found"
        />
      )}
    </section>
  );
}
