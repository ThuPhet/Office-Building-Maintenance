import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useLocations } from '@/features/master-data/hooks/use-locations';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import { useManagerQueue } from '@/features/requests/hooks/use-manager-queue';
import type {
  ManagerQueueStatus,
  ManagerRequestListItem
} from '@/features/requests/types/request.types';
import {
  MANAGER_QUEUE_STATUSES,
  REQUEST_STATUS
} from '@/shared/constants/request-statuses';
import { formatDateTime } from '@/shared/lib/format';
import {
  Button,
  DataTable,
  FilterBar,
  Input,
  Select
} from '@/shared/ui';
import { PriorityChip } from '@/shared/ui/priority-chip';
import { StatusBadge } from '@/shared/ui/status-badge';

const statusFilters: ManagerQueueStatus[] = [...MANAGER_QUEUE_STATUSES];
const STATUS_FILTER_LABELS: Record<ManagerQueueStatus, string> = {
  [REQUEST_STATUS.Submitted]: 'Status: New',
  [REQUEST_STATUS.InReview]: 'Status: Triaged',
  [REQUEST_STATUS.Rejected]: 'Status: Rejected'
};

export function ManagerQueuePage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ManagerQueueStatus>(
    REQUEST_STATUS.Submitted
  );
  const [search, setSearch] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [page, setPage] = useState(1);
  const prioritiesQuery = usePriorities();
  const locationsQuery = useLocations();
  const query = useManagerQueue({
    status,
    search: search.trim() || undefined,
    priorityId: priorityId ? Number(priorityId) : undefined,
    locationId: locationId ? Number(locationId) : undefined,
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
  const locationOptions = [
    { label: 'Location: All Locations', value: '' },
    ...(locationsQuery.data ?? []).map((location) => ({
      label: `Location: Floor ${location.floorNo}`,
      value: location.id
    }))
  ];
  const statusOptions = [
    { label: 'Status: New, Triaged', value: '' },
    ...statusFilters.map((nextStatus) => ({
      label: STATUS_FILTER_LABELS[nextStatus],
      value: nextStatus
    }))
  ];

  function openRequest(id: string) {
    navigate(`/manager/requests/${id}`);
  }

  return (
    <section className="feature-page manager-queue-page">
      <div className="feature-page__header manager-page-title">
        <div>
          <h2>Manager Request Queue</h2>
        </div>
      </div>

      <FilterBar className="manager-filter-bar manager-queue-filter-bar">
        <Input
          aria-label="Search by ticket, title, or location"
          className="manager-search-input"
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search by ticket ID, title, or location"
          value={search}
        />
        <Select
          aria-label="Priority filter"
          onChange={(event) => {
            setPriorityId(event.target.value);
            setPage(1);
          }}
          options={priorityOptions}
          value={priorityId}
        />
        <Select
          aria-label="Status filter"
          onChange={(event) => {
            const nextStatus = event.target.value as ManagerQueueStatus | '';
            setStatus(nextStatus || REQUEST_STATUS.Submitted);
            setPage(1);
          }}
          options={statusOptions}
          value={status}
        />
        <Select
          aria-label="Location filter"
          onChange={(event) => {
            setLocationId(event.target.value);
            setPage(1);
          }}
          options={locationOptions}
          value={locationId}
        />
      </FilterBar>

      <ManagerQueueTable
        isError={query.isError}
        isLoading={query.isLoading}
        items={query.data?.items ?? []}
        onOpen={openRequest}
        onRetry={() => void query.refetch()}
      />

      {query.data ? <ManagerQueuePagination meta={query.data.meta} onPageChange={setPage} /> : null}
    </section>
  );
}

function ManagerQueueTable({
  isError,
  isLoading,
  items,
  onOpen,
  onRetry
}: {
  isError: boolean;
  isLoading: boolean;
  items: ManagerRequestListItem[];
  onOpen: (id: string) => void;
  onRetry: () => void;
}) {
  return (
    <DataTable<ManagerRequestListItem>
      columns={[
        {
          key: 'ticket',
          header: 'Ticket',
          render: (item) => <strong>{item.ticketNo}</strong>
        },
        { key: 'title', header: 'Title', render: (item) => item.title },
        {
          key: 'location',
          header: 'Location',
          render: (item) => item.location.name
        },
        {
          key: 'category',
          header: 'Category',
          render: (item) => item.category?.name ?? item.reportedCategory?.name ?? '-'
        },
        {
          key: 'priority',
          header: 'Priority',
          render: (item) => (
            <PriorityChip
              code={item.priority?.code ?? item.reportedPriority?.code ?? 'PLAN'}
              label={item.priority?.name ?? item.reportedPriority?.name ?? 'Not set'}
            />
          )
        },
        {
          key: 'status',
          header: 'Status',
          render: (item) => <StatusBadge status={item.status} />
        },
        {
          key: 'created',
          header: 'Created Date',
          render: (item) => formatDateTime(item.createdAt)
        },
        {
          key: 'due',
          header: 'Due Date',
          render: (item) => (item.dueAt ? formatDateTime(item.dueAt) : '-')
        },
        {
          key: 'assignee',
          header: 'Assignee',
          render: (item) => item.activeAssignmentTechnician?.fullName ?? '-'
        },
        {
          key: 'actions',
          header: 'Action',
          render: (item) => (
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
          )
        }
      ]}
      emptyDescription="Adjust filters or search terms to find matching requests."
      emptyTitle="No requests found"
      errorDescription="The manager queue could not be loaded."
      errorTitle="Unable to load queue"
      isError={isError}
      isLoading={isLoading}
      items={items}
      onRetry={onRetry}
      onRowOpen={(item) => onOpen(item.id)}
      rowKey={(item) => item.id}
      tableClassName="manager-queue-table"
    />
  );
}

function ManagerQueuePagination({
  meta,
  onPageChange
}: {
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  onPageChange: (page: number) => void;
}) {
  const pages = Array.from({ length: Math.min(meta.totalPages, 3) }, (_, index) => index + 1);
  const waitingCount = meta.total;

  return (
    <div className="manager-queue-pagination">
      <span>{`Showing ${waitingCount} requests waiting for triage.`}</span>
      <div>
        <Button
          disabled={meta.page <= 1}
          onClick={() => onPageChange(Math.max(1, meta.page - 1))}
          type="button"
          variant="ghost"
        >
          Previous
        </Button>
        {pages.map((pageNumber) => (
          <button
            aria-current={meta.page === pageNumber ? 'page' : undefined}
            className={meta.page === pageNumber ? 'is-active' : ''}
            key={pageNumber}
            onClick={() => onPageChange(pageNumber)}
            type="button"
          >
            {pageNumber}
          </button>
        ))}
        <Button
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          type="button"
          variant="ghost"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
