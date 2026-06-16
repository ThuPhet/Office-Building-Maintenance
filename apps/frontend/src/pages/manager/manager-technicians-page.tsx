import { type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useTechnicians } from '@/features/technicians/hooks/use-technicians';
import type {
  TechnicianListItem,
  TechnicianSort,
  TechnicianWorkloadBand
} from '@/features/technicians/types/technician.types';
import { Button } from '@/shared/ui';
import { ErrorState } from '@/shared/ui/error-state';
import { LoadingSkeleton } from '@/shared/ui/loading-skeleton';
import { cn } from '@/shared/utils/cn';

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{ value: '' | 'Active' | 'Locked'; label: string }> = [
  { value: '', label: 'Status: All' },
  { value: 'Active', label: 'Status: Active' },
  { value: 'Locked', label: 'Status: Locked' }
];

const WORKLOAD_OPTIONS: Array<{
  value: '' | TechnicianWorkloadBand;
  label: string;
}> = [
  { value: '', label: 'Availability: All' },
  { value: 'idle', label: 'Availability: Idle' },
  { value: 'balanced', label: 'Availability: Available' },
  { value: 'busy', label: 'Availability: Busy' },
  { value: 'overloaded', label: 'Availability: Overloaded' }
];

const SORT_OPTIONS: Array<{ value: TechnicianSort; label: string }> = [
  { value: 'fullName', label: 'Sort: Name' },
  { value: 'activeAssignmentCount', label: 'Sort: Active tasks' },
  { value: 'lastAssignedAt', label: 'Sort: Last assigned' }
];

const AVAILABILITY_LABEL: Record<TechnicianWorkloadBand, string> = {
  idle: 'Idle',
  balanced: 'Available',
  busy: 'Busy',
  overloaded: 'Overloaded'
};

const AVAILABILITY_TONE: Record<
  TechnicianWorkloadBand,
  'info' | 'success' | 'warning' | 'danger'
> = {
  idle: 'info',
  balanced: 'success',
  busy: 'warning',
  overloaded: 'danger'
};

export function ManagerTechniciansPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1);
  const search = searchParams.get('search') ?? '';
  const status = searchParams.get('status') ?? '';
  const workload = (searchParams.get('workload') ?? '') as
    | ''
    | TechnicianWorkloadBand;
  const sort = (searchParams.get('sort') ?? 'fullName') as TechnicianSort;

  const query = useTechnicians({
    search: search || undefined,
    status: status || undefined,
    workload: workload || undefined,
    sort,
    page,
    pageSize: PAGE_SIZE
  });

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

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    updateParam('search', event.target.value);
  }

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    updateParam('status', event.target.value);
  }

  function handleWorkloadChange(event: ChangeEvent<HTMLSelectElement>) {
    updateParam('workload', event.target.value);
  }

  function handleSortChange(event: ChangeEvent<HTMLSelectElement>) {
    updateParam('sort', event.target.value);
  }

  function handlePageChange(nextPage: number) {
    updateParam('page', String(nextPage), false);
  }

  function openTechnician(id: string) {
    navigate(`/manager/technicians/${id}`);
  }

  const items = query.data?.items ?? [];
  const meta = query.data?.meta;

  return (
    <section className="feature-page mgr-tech manager-technicians-page">
      <header className="mgr-tech__heading">
        <h2>Technicians</h2>
      </header>

      <div className="mgr-tech__filters" role="search">
        <label className="mgr-tech__search">
          <SearchIcon />
          <input
            aria-label="Search technicians"
            onChange={handleSearchChange}
            placeholder="Search technician by name, username, or email…"
            type="search"
            value={search}
          />
        </label>
        <div className="mgr-tech__select-group">
          <label className="mgr-tech__select">
            <span className="visually-hidden">Account status filter</span>
            <select
              aria-label="Account status filter"
              onChange={handleStatusChange}
              value={status}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
          <label className="mgr-tech__select">
            <span className="visually-hidden">Availability filter</span>
            <select
              aria-label="Availability filter"
              onChange={handleWorkloadChange}
              value={workload}
            >
              {WORKLOAD_OPTIONS.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
          <label className="mgr-tech__select">
            <span className="visually-hidden">Sort technicians</span>
            <select
              aria-label="Sort technicians"
              onChange={handleSortChange}
              value={sort}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
        </div>
      </div>

      <div className="mgr-tech__panel">
        <div className="mgr-tech__table-wrap">
          <TechniciansTable
            isError={query.isError}
            isLoading={query.isLoading}
            items={items}
            onOpen={openTechnician}
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>

      {meta ? (
        <NumberedPagination
          onPageChange={handlePageChange}
          page={meta.page}
          totalPages={Math.max(meta.totalPages, 1)}
        />
      ) : null}
    </section>
  );
}

interface TechniciansTableProps {
  isError: boolean;
  isLoading: boolean;
  items: TechnicianListItem[];
  onOpen: (id: string) => void;
  onRetry: () => void;
}

function TechniciansTable({
  isError,
  isLoading,
  items,
  onOpen,
  onRetry
}: TechniciansTableProps) {
  if (isError) {
    return (
      <div className="mgr-tech__table-state">
        <ErrorState
          action={
            <Button onClick={onRetry} type="button">
              Retry
            </Button>
          }
          description="Technician roster could not be loaded."
          title="Unable to load technicians"
        />
      </div>
    );
  }

  return (
    <table className="mgr-tech__table">
      <thead>
        <tr>
          <th scope="col">Technician</th>
          <th scope="col">ID</th>
          <th scope="col">Email</th>
          <th scope="col">Current Tasks</th>
          <th scope="col">Status</th>
          <th scope="col">Availability</th>
          <th scope="col">Last Assigned</th>
          <th className="mgr-tech__action-col" scope="col">
            Action
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          <tr>
            <td className="mgr-tech__table-state" colSpan={8}>
              <LoadingSkeleton lines={5} />
            </td>
          </tr>
        ) : items.length === 0 ? (
          <tr>
            <td className="mgr-tech__empty" colSpan={8}>
              No technicians match the current filters.
            </td>
          </tr>
        ) : (
          items.map((item) => (
            <TechnicianRow
              item={item}
              key={item.id}
              onOpen={() => onOpen(item.id)}
            />
          ))
        )}
      </tbody>
    </table>
  );
}

interface TechnicianRowProps {
  item: TechnicianListItem;
  onOpen: () => void;
}

function TechnicianRow({ item, onOpen }: TechnicianRowProps) {
  return (
    <tr
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen();
        }
      }}
      tabIndex={0}
    >
      <td>
        <div className="mgr-tech__person">
          <span aria-hidden="true" className="mgr-tech__avatar">
            {getInitials(item.fullName)}
          </span>
          <span className="mgr-tech__person-name">{item.fullName}</span>
        </div>
      </td>
      <td className="mgr-tech__cell-muted">{item.username}</td>
      <td className="mgr-tech__cell-muted">{item.email}</td>
      <td>{item.activeAssignmentCount}</td>
      <td>
        <StatusPill status={item.accountStatus} />
      </td>
      <td>
        <AvailabilityPill band={item.workloadBand} />
      </td>
      <td className="mgr-tech__cell-muted">
        {formatShortDate(item.lastAssignedAt)}
      </td>
      <td className="mgr-tech__action-cell">
        <button
          className="mgr-tech__row-button"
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

interface StatusPillProps {
  status: string;
}

function StatusPill({ status }: StatusPillProps) {
  const normalized = (status ?? '').trim();
  const tone =
    normalized === 'Active'
      ? 'success'
      : normalized === 'Locked'
        ? 'danger'
        : 'neutral';

  return (
    <span className={cn('mgr-tech__status-pill', `mgr-tech__status-pill--${tone}`)}>
      {normalized || 'Unknown'}
    </span>
  );
}

interface AvailabilityPillProps {
  band: TechnicianWorkloadBand;
}

function AvailabilityPill({ band }: AvailabilityPillProps) {
  return (
    <span
      className={cn(
        'mgr-tech__avail-pill',
        `mgr-tech__avail-pill--${AVAILABILITY_TONE[band]}`
      )}
    >
      {AVAILABILITY_LABEL[band]}
    </span>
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
    <nav aria-label="Pagination" className="mgr-tech__pagination">
      <button
        className="mgr-tech__pager-btn"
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
            className="mgr-tech__pager-ellipsis"
            key={`gap-${index}`}
          >
            …
          </span>
        ) : (
          <button
            aria-current={entry === page ? 'page' : undefined}
            className={cn(
              'mgr-tech__pager-page',
              entry === page && 'is-active'
            )}
            key={entry}
            onClick={() => onPageChange(entry)}
            type="button"
          >
            {entry}
          </button>
        )
      )}
      <button
        className="mgr-tech__pager-btn"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        type="button"
      >
        Next »
      </button>
    </nav>
  );
}

function paginationRange(
  page: number,
  total: number
): Array<number | '…'> {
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

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }

  return ((parts[0]![0] ?? '') + (parts[parts.length - 1]![0] ?? '')).toUpperCase();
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
