import { useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useManagerDashboard } from '@/features/dashboard/hooks/use-manager-dashboard';
import type { DashboardSlaAlert } from '@/features/dashboard/types/dashboard.types';
import { useManagerAllRequests } from '@/features/manager-requests/hooks/use-manager-all-requests';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import type { ManagerRequestListItem } from '@/features/requests/types/request.types';
import { PRIORITY_DEFINITIONS, type PriorityCode } from '@/shared/constants/priorities';
import {
  REQUEST_STATUS,
  REQUEST_STATUS_DEFINITIONS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { Button } from '@/shared/ui';
import { ErrorState } from '@/shared/ui/error-state';
import { LoadingSkeleton } from '@/shared/ui/loading-skeleton';
import { cn } from '@/shared/utils/cn';

const RECENT_PAGE_SIZE = 5;

const STATUS_FILTER_OPTIONS: Array<{ value: 'ALL' | RequestStatusCode; label: string }> = [
  { value: 'ALL', label: 'Status: All' },
  ...Object.entries(REQUEST_STATUS_DEFINITIONS).map(([value, def]) => ({
    value: value as RequestStatusCode,
    label: `Status: ${def.label}`
  }))
];

export function ManagerDashboardPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [status, setStatus] = useState<'ALL' | RequestStatusCode>('ALL');

  const dashboardQuery = useManagerDashboard({});
  const prioritiesQuery = usePriorities();
  const recentRequestsQuery = useManagerAllRequests(
    useMemo(
      () => ({
        sort: 'createdAt' as const,
        page: 1,
        pageSize: RECENT_PAGE_SIZE,
        search: search.trim() || undefined,
        priorityId: priorityId ? Number(priorityId) : undefined,
        status: status === 'ALL' ? undefined : [status]
      }),
      [priorityId, search, status]
    )
  );

  const dashboardData = dashboardQuery.data;

  const slaAlerts = useMemo(() => {
    if (!dashboardData) {
      return [];
    }
    const trimmedSearch = search.trim().toLowerCase();
    const priorityFilter = priorityId.trim();

    return dashboardData.slaAlerts.filter((alert) => {
      if (status !== 'ALL' && alert.status !== status) {
        return false;
      }
      if (priorityFilter) {
        const alertPriorityId = String(alert.priority?.id ?? '');
        if (alertPriorityId !== priorityFilter) {
          return false;
        }
      }
      if (trimmedSearch) {
        const haystack = [alert.ticketNo, alert.title]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(trimmedSearch)) {
          return false;
        }
      }
      return true;
    });
  }, [dashboardData, priorityId, search, status]);

  if (dashboardQuery.isLoading) {
    return (
      <section className="feature-page mgr-dashboard manager-dashboard-page">
        <header className="mgr-dashboard__heading">
          <h2>Manager Dashboard</h2>
        </header>
        <LoadingSkeleton lines={10} />
      </section>
    );
  }

  if (dashboardQuery.isError || !dashboardData) {
    return (
      <section className="feature-page mgr-dashboard manager-dashboard-page">
        <header className="mgr-dashboard__heading">
          <h2>Manager Dashboard</h2>
        </header>
        <ErrorState
          action={
            <Button onClick={() => void dashboardQuery.refetch()} type="button">
              Retry
            </Button>
          }
          description="Manager dashboard metrics could not be loaded."
          title="Unable to load dashboard"
        />
      </section>
    );
  }

  const statusCount = (code: keyof typeof REQUEST_STATUS_DEFINITIONS) =>
    dashboardData.countsByStatus.find((item) => item.code === code)?.count ?? 0;

  const priorityOptions = [
    { value: '', label: 'Priority: All' },
    ...(prioritiesQuery.data ?? []).map((priority) => ({
      value: String(priority.id),
      label: `Priority: ${priority.name}`
    }))
  ];

  function openRequest(id: string) {
    navigate(`/manager/requests/${id}`);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    setSearch(event.target.value);
  }

  function handlePriorityChange(event: ChangeEvent<HTMLSelectElement>) {
    setPriorityId(event.target.value);
  }

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    setStatus(event.target.value as 'ALL' | RequestStatusCode);
  }

  const recentItems = recentRequestsQuery.data?.items ?? [];
  const now = new Date();

  return (
    <section className="feature-page mgr-dashboard manager-dashboard-page">
      <header className="mgr-dashboard__heading">
        <h2>Manager Dashboard</h2>
      </header>

      <section aria-label="Portfolio summary" className="mgr-dashboard__kpi-grid">
        <KpiCard
          actionLabel="Open Request Queue"
          actionTo={dashboardData.drilldown.byStatus.Submitted ?? '/manager/queue'}
          description="Awaiting triage"
          icon={<PlusCircleIcon />}
          title="New Requests"
          value={statusCount(REQUEST_STATUS.Submitted)}
        />
        <KpiCard
          actionLabel="View requests"
          actionTo={dashboardData.drilldown.byStatus.InProgress ?? '/manager/requests'}
          description="Currently being worked on"
          icon={<ClockIcon />}
          title="In Progress"
          value={statusCount(REQUEST_STATUS.InProgress)}
        />
        <KpiCard
          actionLabel="View requests"
          actionTo={dashboardData.drilldown.byStatus.OnHold ?? '/manager/requests'}
          description="Blocked due to parts"
          icon={<PackageIcon />}
          title="Waiting Parts"
          value={statusCount(REQUEST_STATUS.OnHold)}
        />
        <KpiCard
          actionLabel="View overdue requests"
          actionTo={dashboardData.drilldown.overdue ?? '/manager/requests?overdue=true'}
          description="Due date passed"
          icon={<AlertTriangleIcon />}
          title="Overdue / SLA Risk"
          tone="danger"
          value={dashboardData.overdueCount}
        />
      </section>

      <div className="mgr-dashboard__filters" role="search">
        <label className="mgr-dashboard__search">
          <SearchIcon />
          <input
            aria-label="Search requests"
            onChange={handleSearchChange}
            placeholder="Search requests..."
            type="search"
            value={search}
          />
        </label>
        <div className="mgr-dashboard__select-group">
          <label className="mgr-dashboard__select">
            <span className="visually-hidden">Priority filter</span>
            <select
              aria-label="Priority filter"
              onChange={handlePriorityChange}
              value={priorityId}
            >
              {priorityOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
          <label className="mgr-dashboard__select">
            <span className="visually-hidden">Status filter</span>
            <select
              aria-label="Status filter"
              onChange={handleStatusChange}
              value={status}
            >
              {STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon />
          </label>
        </div>
      </div>

      <section aria-labelledby="mgr-dashboard-sla-heading" className="mgr-dashboard__panel-section">
        <header className="mgr-dashboard__panel-header">
          <h3 className="mgr-dashboard__panel-title" id="mgr-dashboard-sla-heading">
            SLA Alerts
          </h3>
        </header>
        <div className="mgr-dashboard__panel">
          <div className="mgr-dashboard__table-wrap">
            <table className="mgr-dashboard__table">
              <thead>
                <tr>
                  <th scope="col">Ticket</th>
                  <th scope="col">Location</th>
                  <th scope="col">Due Date</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created Date</th>
                  <th
                    className="mgr-dashboard__action-col"
                    scope="col"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {slaAlerts.length === 0 ? (
                  <EmptyRow
                    columns={7}
                    label="No SLA alerts match the current filters."
                  />
                ) : (
                  slaAlerts.map((alert) => (
                    <SlaAlertRow
                      alert={alert}
                      key={alert.id}
                      now={now}
                      onOpen={openRequest}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="mgr-dashboard-recent-heading"
        className="mgr-dashboard__panel-section"
      >
        <header className="mgr-dashboard__panel-header">
          <h3 className="mgr-dashboard__panel-title" id="mgr-dashboard-recent-heading">
            Recent Requests
          </h3>
          <Link className="mgr-dashboard__panel-cta" to="/manager/queue">
            View Request Queue
          </Link>
        </header>
        <div className="mgr-dashboard__panel">
          <div className="mgr-dashboard__table-wrap">
            <RecentRequestsTable
              isError={recentRequestsQuery.isError}
              isLoading={recentRequestsQuery.isLoading}
              items={recentItems}
              onOpen={openRequest}
              onRetry={() => void recentRequestsQuery.refetch()}
            />
          </div>
        </div>
      </section>
    </section>
  );
}

interface KpiCardProps {
  actionLabel: string;
  actionTo: string;
  description: string;
  icon: ReactNode;
  title: string;
  tone?: 'default' | 'danger';
  value: ReactNode;
}

function KpiCard({
  actionLabel,
  actionTo,
  description,
  icon,
  title,
  tone = 'default',
  value
}: KpiCardProps) {
  return (
    <article className={cn('mgr-dashboard__kpi', tone === 'danger' && 'mgr-dashboard__kpi--danger')}>
      <header className="mgr-dashboard__kpi-header">
        <span className="mgr-dashboard__kpi-title">{title}</span>
        <span aria-hidden="true" className="mgr-dashboard__kpi-icon">
          {icon}
        </span>
      </header>
      <strong className="mgr-dashboard__kpi-value">{value}</strong>
      <span className="mgr-dashboard__kpi-desc">{description}</span>
      <Link className="mgr-dashboard__kpi-link" to={actionTo}>
        {actionLabel}
        <ArrowRightIcon />
      </Link>
    </article>
  );
}

interface SlaAlertRowProps {
  alert: DashboardSlaAlert;
  now: Date;
  onOpen: (id: string) => void;
}

function SlaAlertRow({ alert, now, onOpen }: SlaAlertRowProps) {
  const due = formatRelativeDueDate(alert.dueAt, now);
  return (
    <tr>
      <td className="mgr-dashboard__cell-strong">{alert.ticketNo}</td>
      <td>{alert.title}</td>
      <td className={cn(due.tone === 'today' && 'mgr-dashboard__due--today')}>
        {due.label}
      </td>
      <td>
        <PriorityPill code={alert.priority?.code} label={alert.priority?.name} />
      </td>
      <td>
        <StatusPill status={alert.status} />
      </td>
      <td className="mgr-dashboard__cell-muted">
        {formatShortDate(alert.dueAt) ?? '-'}
      </td>
      <td className="mgr-dashboard__action-cell">
        <button
          className="mgr-dashboard__row-button"
          onClick={() => onOpen(alert.id)}
          type="button"
        >
          View
        </button>
      </td>
    </tr>
  );
}

interface RecentRequestsTableProps {
  isError: boolean;
  isLoading: boolean;
  items: ManagerRequestListItem[];
  onOpen: (id: string) => void;
  onRetry: () => void;
}

function RecentRequestsTable({
  isError,
  isLoading,
  items,
  onOpen,
  onRetry
}: RecentRequestsTableProps) {
  if (isError) {
    return (
      <div className="mgr-dashboard__table-state">
        <ErrorState
          action={
            <Button onClick={onRetry} type="button">
              Retry
            </Button>
          }
          description="Recent requests could not be loaded."
          title="Unable to load recent requests"
        />
      </div>
    );
  }

  return (
    <table className="mgr-dashboard__table">
      <thead>
        <tr>
          <th scope="col">Ticket</th>
          <th scope="col">Title</th>
          <th scope="col">Location</th>
          <th scope="col">Priority</th>
          <th scope="col">Status</th>
          <th scope="col">Created Date</th>
          <th className="mgr-dashboard__action-col" scope="col">
            Action
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          <tr>
            <td className="mgr-dashboard__table-state" colSpan={7}>
              <LoadingSkeleton lines={4} />
            </td>
          </tr>
        ) : items.length === 0 ? (
          <EmptyRow columns={7} label="No requests match the current filters." />
        ) : (
          items.map((item) => (
            <tr key={item.id}>
              <td className="mgr-dashboard__cell-strong">{item.ticketNo}</td>
              <td>{item.title}</td>
              <td>{item.location.name}</td>
              <td>
                <PriorityPill
                  code={item.priority?.code ?? item.reportedPriority?.code}
                  label={item.priority?.name ?? item.reportedPriority?.name}
                />
              </td>
              <td>
                <StatusPill status={item.status} />
              </td>
              <td className="mgr-dashboard__cell-muted">
                {formatShortDate(item.createdAt) ?? '-'}
              </td>
              <td className="mgr-dashboard__action-cell">
                <button
                  className="mgr-dashboard__row-button"
                  onClick={() => onOpen(item.id)}
                  type="button"
                >
                  View
                </button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

interface EmptyRowProps {
  columns: number;
  label: string;
}

function EmptyRow({ columns, label }: EmptyRowProps) {
  return (
    <tr>
      <td className="mgr-dashboard__empty" colSpan={columns}>
        {label}
      </td>
    </tr>
  );
}

interface PriorityPillProps {
  code?: string;
  label?: string;
}

function PriorityPill({ code, label }: PriorityPillProps) {
  const safeCode = code && code in PRIORITY_DEFINITIONS ? (code as PriorityCode) : undefined;
  const tone = safeCode ? PRIORITY_PILL_TONE[safeCode] : 'planned';
  const text = label ?? (safeCode ? PRIORITY_DEFINITIONS[safeCode].label : 'Not set');

  return (
    <span className={cn('mgr-dashboard__priority-pill', `mgr-dashboard__priority-pill--${tone}`)}>
      {text}
    </span>
  );
}

interface StatusPillProps {
  status: RequestStatusCode;
}

function StatusPill({ status }: StatusPillProps) {
  return (
    <span className="mgr-dashboard__status-pill">
      {REQUEST_STATUS_DEFINITIONS[status].label}
    </span>
  );
}

const PRIORITY_PILL_TONE: Record<PriorityCode, 'critical' | 'high' | 'medium' | 'low' | 'planned'> = {
  CRIT: 'critical',
  HIGH: 'high',
  MED: 'medium',
  LOW: 'low',
  PLAN: 'planned'
};

function formatRelativeDueDate(value: string | undefined, now: Date) {
  if (!value) {
    return { label: '-', tone: 'default' as const };
  }
  const due = new Date(value);
  if (Number.isNaN(due.getTime())) {
    return { label: '-', tone: 'default' as const };
  }
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round(
    (startOfDay(due) - startOfDay(now)) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) {
    return { label: 'Today', tone: 'today' as const };
  }
  if (diffDays === 1) {
    return { label: 'Tomorrow', tone: 'default' as const };
  }
  if (diffDays === -1) {
    return { label: 'Yesterday', tone: 'today' as const };
  }
  return {
    label: new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short' }).format(due),
    tone: diffDays < 0 ? ('today' as const) : ('default' as const)
  };
}

function formatShortDate(value: string | undefined) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short' }).format(date);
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

function PlusCircleIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function PackageIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
      <path d="M3 8l9 5 9-5M12 13v8" />
    </svg>
  );
}

function AlertTriangleIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M12 4 3 19h18L12 4Z" />
      <path d="M12 10v4" />
      <circle cx="12" cy="17" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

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
