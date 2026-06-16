import { type ChangeEvent, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useCategories } from '@/features/master-data/hooks/use-categories';
import { useLocations } from '@/features/master-data/hooks/use-locations';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import { useManagerAllRequests } from '@/features/manager-requests/hooks/use-manager-all-requests';
import type { ManagerRequestListItem } from '@/features/requests/types/request.types';
import { useTechnicians } from '@/features/technicians/hooks/use-technicians';
import {
  PRIORITY_DEFINITIONS,
  type PriorityCode
} from '@/shared/constants/priorities';
import {
  REQUEST_STATUS_DEFINITIONS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { isOverdue } from '@/shared/lib/overdue';
import { ErrorState } from '@/shared/ui/error-state';
import { LoadingSkeleton } from '@/shared/ui/loading-skeleton';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

const PAGE_SIZE = 10;

type DateRangePreset = 'all' | '7d' | '30d' | '90d';

const DATE_RANGE_OPTIONS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'all', label: 'Date Range: All time' },
  { value: '7d', label: 'Date Range: Last 7 days' },
  { value: '30d', label: 'Date Range: Last 30 days' },
  { value: '90d', label: 'Date Range: Last 90 days' }
];

const PRIORITY_TONE: Record<PriorityCode, 'danger' | 'warning' | 'info' | 'neutral' | 'primary'> = {
  CRIT: 'danger',
  HIGH: 'danger',
  MED: 'warning',
  LOW: 'neutral',
  PLAN: 'primary'
};

const STATUS_TONE: Record<
  RequestStatusCode,
  'info' | 'primary' | 'warning' | 'success' | 'neutral' | 'danger'
> = {
  Submitted: 'info',
  InReview: 'primary',
  Assigned: 'neutral',
  InProgress: 'primary',
  OnHold: 'warning',
  Resolved: 'success',
  Closed: 'neutral',
  Rejected: 'danger'
};

const STATUS_OPTIONS = Object.entries(REQUEST_STATUS_DEFINITIONS).map(
  ([code, def]) => ({ value: code as RequestStatusCode, label: def.label })
);

export function ManagerAllRequestsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const locationsQuery = useLocations();
  const categoriesQuery = useCategories();
  const prioritiesQuery = usePriorities();
  const techniciansQuery = useTechnicians({ pageSize: 100 });

  const search = searchParams.get('search') ?? '';
  const priorityId = searchParams.get('priorityId') ?? '';
  const statusParam = searchParams.get('status') ?? '';
  const status = (statusParam in REQUEST_STATUS_DEFINITIONS
    ? (statusParam as RequestStatusCode)
    : '') as RequestStatusCode | '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const locationId = searchParams.get('locationId') ?? '';
  const technicianId = searchParams.get('technicianId') ?? '';
  const dateRange = ((searchParams.get('dateRange') ?? 'all') as DateRangePreset);
  const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1);

  const params = useMemo(() => {
    return {
      status: status ? [status] : undefined,
      priorityId: toPositiveNumber(priorityId),
      categoryId: toPositiveNumber(categoryId),
      locationId: toPositiveNumber(locationId),
      technicianId: toPositiveNumber(technicianId),
      assignmentScope: 'active' as const,
      from: presetToFromDate(dateRange),
      search: search || undefined,
      sort: 'createdAt' as const,
      page,
      pageSize: PAGE_SIZE
    };
  }, [
    status,
    priorityId,
    categoryId,
    locationId,
    technicianId,
    dateRange,
    search,
    page
  ]);

  const query = useManagerAllRequests(params);
  const items = query.data?.items ?? [];
  const meta = query.data?.meta;

  function updateParam(key: string, value: string, resetPage = true) {
    const next = new URLSearchParams(searchParams);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    if (resetPage) {
      next.set('page', '1');
    }

    setSearchParams(next);
  }

  return (
    <section className="feature-page mgr-req manager-all-requests-page">
      <header className="mgr-req__heading">
        <h2>All Maintenance Requests</h2>
      </header>

      <div className="mgr-req__filters" role="search">
        <label className="mgr-req__search">
          <SearchIcon />
          <input
            aria-label="Search maintenance requests"
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              updateParam('search', event.target.value)
            }
            placeholder="Search by ticket ID, title, technician, or location"
            type="search"
            value={search}
          />
        </label>

        <div className="mgr-req__select-group">
          <FilterSelect
            label="Priority filter"
            onChange={(value) => updateParam('priorityId', value)}
            options={[
              { value: '', label: 'Priority: All' },
              ...(prioritiesQuery.data ?? []).map((priority) => ({
                value: priority.id,
                label: `Priority: ${priority.name}`
              }))
            ]}
            value={priorityId}
          />
          <FilterSelect
            label="Status filter"
            onChange={(value) => updateParam('status', value)}
            options={[
              { value: '', label: 'Status: All' },
              ...STATUS_OPTIONS.map((option) => ({
                value: option.value,
                label: `Status: ${option.label}`
              }))
            ]}
            value={status}
          />
          <FilterSelect
            label="Category filter"
            onChange={(value) => updateParam('categoryId', value)}
            options={[
              { value: '', label: 'Category: All' },
              ...(categoriesQuery.data ?? []).map((category) => ({
                value: category.id,
                label: `Category: ${category.name}`
              }))
            ]}
            value={categoryId}
          />
          <FilterSelect
            label="Location filter"
            onChange={(value) => updateParam('locationId', value)}
            options={[
              { value: '', label: 'Location: All Locations' },
              ...(locationsQuery.data ?? []).map((location) => ({
                value: location.id,
                label: `Location: ${location.roomCode} ${location.roomName}`
              }))
            ]}
            value={locationId}
          />
          <FilterSelect
            label="Technician filter"
            onChange={(value) => updateParam('technicianId', value)}
            options={[
              { value: '', label: 'Technician: All Technicians' },
              ...(techniciansQuery.data?.items ?? []).map((technician) => ({
                value: technician.id,
                label: `Technician: ${technician.fullName}`
              }))
            ]}
            value={technicianId}
          />
          <FilterSelect
            label="Date range filter"
            onChange={(value) =>
              updateParam('dateRange', value === 'all' ? '' : value)
            }
            options={DATE_RANGE_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label
            }))}
            value={dateRange}
          />
        </div>
      </div>

      <div className="mgr-req__panel">
        <div className="mgr-req__table-wrap">
          <RequestsTable
            isError={query.isError}
            isLoading={query.isLoading}
            items={items}
            onOpen={(id) => navigate(`/manager/requests/${id}`)}
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>

      {meta ? (
        <NumberedPagination
          onPageChange={(nextPage) => updateParam('page', String(nextPage), false)}
          page={meta.page}
          totalPages={Math.max(meta.totalPages, 1)}
        />
      ) : null}
    </section>
  );
}

interface FilterSelectProps {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  value: string;
}

function FilterSelect({ label, onChange, options, value }: FilterSelectProps) {
  return (
    <label className="mgr-req__select">
      <span className="visually-hidden">{label}</span>
      <select
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={`${label}-${option.value || 'all'}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon />
    </label>
  );
}

interface RequestsTableProps {
  isError: boolean;
  isLoading: boolean;
  items: ManagerRequestListItem[];
  onOpen: (id: string) => void;
  onRetry: () => void;
}

function RequestsTable({
  isError,
  isLoading,
  items,
  onOpen,
  onRetry
}: RequestsTableProps) {
  if (isError) {
    return (
      <div className="mgr-req__table-state">
        <ErrorState
          action={
            <Button onClick={onRetry} type="button">
              Retry
            </Button>
          }
          description="All maintenance requests could not be loaded."
          title="Unable to load requests"
        />
      </div>
    );
  }

  return (
    <table className="mgr-req__table">
      <thead>
        <tr>
          <th className="mgr-req__check-col" scope="col">
            <span aria-hidden="true" className="mgr-req__check-box" />
            <span className="visually-hidden">Select row</span>
          </th>
          <th scope="col">Ticket</th>
          <th scope="col">Title</th>
          <th scope="col">Category</th>
          <th scope="col">Location</th>
          <th scope="col">Priority</th>
          <th scope="col">Status</th>
          <th scope="col">Assignee</th>
          <th scope="col">Created Date</th>
          <th scope="col">Due Date</th>
          <th className="mgr-req__action-col" scope="col">
            Action
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          <tr>
            <td className="mgr-req__table-state" colSpan={11}>
              <LoadingSkeleton lines={5} />
            </td>
          </tr>
        ) : items.length === 0 ? (
          <tr>
            <td className="mgr-req__empty" colSpan={11}>
              No requests match the current filters.
            </td>
          </tr>
        ) : (
          items.map((item) => (
            <RequestRow item={item} key={item.id} onOpen={() => onOpen(item.id)} />
          ))
        )}
      </tbody>
    </table>
  );
}

interface RequestRowProps {
  item: ManagerRequestListItem;
  onOpen: () => void;
}

function RequestRow({ item, onOpen }: RequestRowProps) {
  const overdue = isOverdue({
    dueAt: item.dueAt,
    statusCode: item.status,
    now: new Date()
  });

  const priorityRef = item.priority ?? item.reportedPriority;
  const categoryRef = item.category ?? item.reportedCategory;

  return (
    <tr
      className={cn(overdue && 'is-overdue')}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen();
        }
      }}
      tabIndex={0}
    >
      <td className="mgr-req__check-cell">
        <span aria-hidden="true" className="mgr-req__check-box" />
      </td>
      <td className="mgr-req__cell-strong">{item.ticketNo}</td>
      <td className="mgr-req__cell-strong">{item.title}</td>
      <td className="mgr-req__cell-muted">{categoryRef?.name ?? '—'}</td>
      <td className="mgr-req__cell-muted">{item.location.name}</td>
      <td>
        <PriorityPill code={priorityRef?.code} label={priorityRef?.name} />
      </td>
      <td>
        <StatusPill status={item.status} />
      </td>
      <td className="mgr-req__cell-strong">
        {item.activeAssignmentTechnician?.fullName ?? '—'}
      </td>
      <td className="mgr-req__cell-muted">{formatShortDate(item.createdAt)}</td>
      <td className={cn('mgr-req__cell-muted', overdue && 'mgr-req__cell-overdue')}>
        {item.dueAt ? formatShortDate(item.dueAt) : '—'}
      </td>
      <td className="mgr-req__action-cell">
        <button
          className="mgr-req__row-button"
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          type="button"
        >
          View
        </button>
      </td>
    </tr>
  );
}

interface PriorityPillProps {
  code?: string;
  label?: string;
}

function PriorityPill({ code, label }: PriorityPillProps) {
  const safeCode = (code && code in PRIORITY_DEFINITIONS ? code : '') as
    | PriorityCode
    | '';
  const tone = safeCode ? PRIORITY_TONE[safeCode] : 'neutral';
  const text = label ?? (safeCode ? PRIORITY_DEFINITIONS[safeCode].label : 'Not set');

  return (
    <span className={cn('mgr-req__pill', `mgr-req__pill--${tone}`)}>{text}</span>
  );
}

interface StatusPillProps {
  status: RequestStatusCode;
}

function StatusPill({ status }: StatusPillProps) {
  const tone = STATUS_TONE[status];
  const label = REQUEST_STATUS_DEFINITIONS[status].label;

  return (
    <span className={cn('mgr-req__pill', `mgr-req__pill--${tone}`)}>{label}</span>
  );
}

interface NumberedPaginationProps {
  onPageChange: (page: number) => void;
  page: number;
  totalPages: number;
}

function NumberedPagination({
  onPageChange,
  page,
  totalPages
}: NumberedPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = paginationRange(page, totalPages);

  return (
    <nav aria-label="Pagination" className="mgr-req__pagination">
      <button
        className="mgr-req__pager-btn"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        type="button"
      >
        « Previous
      </button>
      {pages.map((entry, index) =>
        entry === '…' ? (
          <span
            aria-hidden="true"
            className="mgr-req__pager-ellipsis"
            key={`gap-${index}`}
          >
            …
          </span>
        ) : (
          <button
            aria-current={entry === page ? 'page' : undefined}
            className={cn('mgr-req__pager-page', entry === page && 'is-active')}
            key={entry}
            onClick={() => onPageChange(entry)}
            type="button"
          >
            {entry}
          </button>
        )
      )}
      <button
        className="mgr-req__pager-btn"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        type="button"
      >
        Next »
      </button>
    </nav>
  );
}

function paginationRange(page: number, total: number): Array<number | '…'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const candidates = new Set<number>([1, total, page, page - 1, page + 1]);
  const sorted = Array.from(candidates)
    .filter((value) => value >= 1 && value <= total)
    .sort((a, b) => a - b);

  const result: Array<number | '…'> = [];
  let prev = 0;

  for (const value of sorted) {
    if (prev && value - prev > 1) {
      result.push('…');
    }
    result.push(value);
    prev = value;
  }

  return result;
}

function presetToFromDate(preset: DateRangePreset): string | undefined {
  if (preset === 'all') {
    return undefined;
  }

  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
  const from = new Date();
  from.setUTCHours(0, 0, 0, 0);
  from.setUTCDate(from.getUTCDate() - days);

  return from.toISOString();
}

function toPositiveNumber(value: string) {
  if (!value) {
    return undefined;
  }

  const numberValue = Number(value);

  return Number.isFinite(numberValue) && numberValue > 0
    ? numberValue
    : undefined;
}

function formatShortDate(value: string | undefined) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: 'short'
  }).format(date);
}

const ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  strokeWidth: 1.75,
  viewBox: '0 0 24 24',
  xmlns: 'http://www.w3.org/2000/svg'
} as const;

function SearchIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
