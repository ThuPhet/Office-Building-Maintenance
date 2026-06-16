import { useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import { useMyTasks } from '@/features/requests/hooks/use-my-tasks';
import type { TechnicianTaskListItem } from '@/features/requests/types/request.types';
import {
  REQUEST_STATUS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { isOverdue } from '@/shared/lib/overdue';
import { Button, ErrorState, LoadingSkeleton } from '@/shared/ui';
import { PriorityChip } from '@/shared/ui/priority-chip';
import { StatusBadge } from '@/shared/ui/status-badge';
import { cn } from '@/shared/utils/cn';

type RecentTab = 'ALL' | RequestStatusCode | 'OVERDUE';

const RECENT_TABS: Array<{ id: RecentTab; label: string }> = [
  { id: 'ALL', label: 'All Tasks' },
  { id: REQUEST_STATUS.Assigned, label: 'Assigned' },
  { id: REQUEST_STATUS.InProgress, label: 'In Progress' },
  { id: REQUEST_STATUS.Resolved, label: 'Completed' },
  { id: 'OVERDUE', label: 'Overdue' }
];

const PREVIEW_ROW_LIMIT = 5;

export function TechnicianDashboardPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<RecentTab>('ALL');
  const [priorityId, setPriorityId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const assignedCountQuery = useMyTasks({
    status: REQUEST_STATUS.Assigned,
    page: 1,
    pageSize: 1
  });
  const inProgressCountQuery = useMyTasks({
    status: REQUEST_STATUS.InProgress,
    page: 1,
    pageSize: 1
  });
  const completedCountQuery = useMyTasks({
    status: REQUEST_STATUS.Resolved,
    page: 1,
    pageSize: 1
  });
  const recentTasksQuery = useMyTasks({ page: 1, pageSize: 50 });
  const prioritiesQuery = usePriorities();

  const countQueries = [assignedCountQuery, inProgressCountQuery, completedCountQuery];
  const isLoading =
    countQueries.some((query) => query.isLoading) || recentTasksQuery.isLoading;
  const isError =
    countQueries.some((query) => query.isError) || recentTasksQuery.isError;

  if (isLoading) {
    return (
      <section className="technician-dashboard-page">
        <LoadingSkeleton lines={10} />
      </section>
    );
  }

  if (isError) {
    return (
      <section className="technician-dashboard-page">
        <ErrorState
          title="Unable to load dashboard"
          description="Technician dashboard data could not be loaded. Try again in a moment."
          action={
            <Button
              type="button"
              onClick={() => {
                countQueries.forEach((query) => void query.refetch());
                void recentTasksQuery.refetch();
              }}
            >
              Retry
            </Button>
          }
        />
      </section>
    );
  }

  const assignedCount = assignedCountQuery.data?.meta.total ?? 0;
  const inProgressCount = inProgressCountQuery.data?.meta.total ?? 0;
  const completedCount = completedCountQuery.data?.meta.total ?? 0;
  const recentItems = recentTasksQuery.data?.items ?? [];
  const now = new Date();
  const overdueItems = recentItems.filter((item) =>
    isOverdue({ dueAt: item.dueAt, statusCode: item.status, now })
  );
  const overdueCount = overdueItems.length;

  const totalTracked = assignedCount + inProgressCount + completedCount;
  const progressPercent =
    totalTracked === 0
      ? 0
      : Math.min(100, Math.round((completedCount / totalTracked) * 100));

  const bannerHeadline = "Today's tasks";
  const bannerCopy = buildBannerCopy({
    assignedCount,
    inProgressCount,
    overdueCount,
    overdueItems
  });

  const filteredRecent = filterRecentItems({
    items: recentItems,
    tab,
    priorityId,
    searchTerm,
    now
  });
  const previewItems = filteredRecent.slice(0, PREVIEW_ROW_LIMIT);
  const showUrgentBanner = overdueCount > 0 || assignedCount > 0;

  const priorityOptions = [
    { label: 'All priorities', value: '' },
    ...(prioritiesQuery.data ?? []).map((priority) => ({
      label: priority.name,
      value: String(priority.id)
    }))
  ];

  function handlePriorityChange(event: ChangeEvent<HTMLSelectElement>) {
    setPriorityId(event.target.value);
  }

  function handleStatusSelectChange(event: ChangeEvent<HTMLSelectElement>) {
    setTab(event.target.value as RecentTab);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    setSearchTerm(event.target.value);
  }

  function openTask(id: string) {
    navigate(`/technician/assignments/${id}`);
  }

  return (
    <section className="technician-dashboard-page">
      <article className="tech-dashboard-banner" aria-label="Today's tasks summary">
        <span className="tech-dashboard-banner__icon" aria-hidden="true">
          <BoltIcon />
        </span>
        <div className="tech-dashboard-banner__copy">
          <strong>{bannerHeadline}</strong>
          <p>{bannerCopy}</p>
        </div>
        <div className="tech-dashboard-banner__progress" aria-live="polite">
          <div className="tech-dashboard-banner__progress-meta">
            <span>
              {completedCount} / {totalTracked} tasks resolved
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progressPercent}
            className="tech-dashboard-banner__progress-track"
            role="progressbar"
          >
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </article>

      <section
        aria-label="Workload summary"
        className="tech-dashboard-stats"
      >
        <StatTile
          accent="violet"
          hint="Awaiting your action"
          icon={<ClipboardIcon />}
          isActive={tab === REQUEST_STATUS.Assigned}
          onSelect={() => setTab(REQUEST_STATUS.Assigned)}
          title="Assigned Tasks"
          value={assignedCount}
        />
        <StatTile
          accent="indigo"
          hint="Currently working"
          icon={<WrenchIcon />}
          isActive={tab === REQUEST_STATUS.InProgress}
          onSelect={() => setTab(REQUEST_STATUS.InProgress)}
          title="In Progress"
          value={inProgressCount}
        />
        <StatTile
          accent="green"
          hint="Resolved by you"
          icon={<CheckCircleIcon />}
          isActive={tab === REQUEST_STATUS.Resolved}
          onSelect={() => setTab(REQUEST_STATUS.Resolved)}
          title="Completed"
          value={completedCount}
        />
        <StatTile
          accent="danger"
          hint="Needs immediate action"
          icon={<AlertTriangleIcon />}
          isActive={tab === 'OVERDUE'}
          onSelect={() => setTab('OVERDUE')}
          title="Overdue"
          value={overdueCount}
        />
      </section>

      <article className="tech-dashboard-recent" aria-label="My recent tasks">
        <header className="tech-dashboard-recent__header">
          <div className="tech-dashboard-recent__intro">
            <p className="tech-dashboard-recent__eyebrow">
              <ListIcon />
              <span>Daily work queue</span>
            </p>
            <h2>My Recent Tasks</h2>
            <p>
              Review assigned work, start new tasks, and jump into the most urgent
              requests first.
            </p>
          </div>

          <div className="tech-dashboard-recent__controls">
            <label className="tech-dashboard-recent__search">
              <SearchIcon />
              <input
                aria-label="Search tasks"
                onChange={handleSearchChange}
                placeholder="Search task ID, title, or location"
                type="search"
                value={searchTerm}
              />
            </label>
            <label className="tech-dashboard-recent__select">
              <span className="visually-hidden">Status</span>
              <select
                aria-label="Status filter"
                onChange={handleStatusSelectChange}
                value={tab}
              >
                {RECENT_TABS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon />
            </label>
            <label className="tech-dashboard-recent__select">
              <span className="visually-hidden">Priority</span>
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
            <Link
              className="ui-button ui-button--primary tech-dashboard-recent__cta"
              to="/technician/assignments"
            >
              View All Tasks
            </Link>
          </div>
        </header>

        <div
          aria-label="Status filters"
          className="tech-dashboard-recent__pills"
          role="tablist"
        >
          {RECENT_TABS.map((option) => (
            <button
              aria-pressed={tab === option.id}
              className={cn(
                'tech-dashboard-recent__pill',
                tab === option.id && 'is-active'
              )}
              key={option.id}
              onClick={() => setTab(option.id)}
              role="tab"
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>

        {showUrgentBanner ? (
          <div className="tech-dashboard-recent__alert" role="status">
            <div>
              <strong>Today&apos;s priority queue</strong>
              <p>{buildPriorityCopy({ overdueCount, assignedCount, inProgressCount })}</p>
            </div>
            {overdueCount > 0 ? (
              <span className="tech-dashboard-recent__alert-badge">
                <ClockIcon />
                Act on urgent items first
              </span>
            ) : null}
          </div>
        ) : null}

        {previewItems.length === 0 ? (
          <div className="tech-dashboard-recent__empty">
            <p>No tasks match the current filters.</p>
            <Link className="text-link" to="/technician/assignments">
              Open the full task list
            </Link>
          </div>
        ) : (
          <div className="tech-dashboard-recent__table-wrap">
            <table className="tech-dashboard-recent__table">
              <thead>
                <tr>
                  <th scope="col">Task ID</th>
                  <th scope="col">Title</th>
                  <th scope="col">Location</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Status</th>
                  <th scope="col">Due Date</th>
                  <th scope="col" className="tech-dashboard-recent__action-col">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {previewItems.map((item) => {
                  const overdue = isOverdue({
                    dueAt: item.dueAt,
                    statusCode: item.status,
                    now
                  });
                  return (
                    <tr
                      className={cn(overdue && 'is-overdue')}
                      key={item.id}
                      onClick={() => openTask(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openTask(item.id);
                        }
                      }}
                      tabIndex={0}
                    >
                      <td className="tech-dashboard-recent__ticket">{item.ticketNo}</td>
                      <td>{item.title}</td>
                      <td className="tech-dashboard-recent__location">
                        {item.location.name}
                      </td>
                      <td>
                        <PriorityChip
                          code={item.priority?.code ?? item.reportedPriority?.code}
                          label={
                            item.priority?.name ??
                            item.reportedPriority?.name ??
                            'Not set'
                          }
                        />
                      </td>
                      <td>
                        {overdue ? (
                          <span className="tech-dashboard-recent__overdue-pill">
                            Overdue
                          </span>
                        ) : (
                          <StatusBadge status={item.status} />
                        )}
                      </td>
                      <td className="tech-dashboard-recent__due">
                        {formatDueDate(item.dueAt, now)}
                      </td>
                      <td className="tech-dashboard-recent__action-cell">
                        {item.status === REQUEST_STATUS.Assigned ? (
                          <Button
                            onClick={(event) => {
                              event.stopPropagation();
                              openTask(item.id);
                            }}
                            type="button"
                          >
                            Start
                          </Button>
                        ) : (
                          <Button
                            onClick={(event) => {
                              event.stopPropagation();
                              openTask(item.id);
                            }}
                            type="button"
                            variant="ghost"
                          >
                            View
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}

interface StatTileProps {
  accent: 'violet' | 'indigo' | 'green' | 'danger';
  hint: string;
  icon: ReactNode;
  isActive: boolean;
  onSelect: () => void;
  title: string;
  value: number;
}

function StatTile({
  accent,
  hint,
  icon,
  isActive,
  onSelect,
  title,
  value
}: StatTileProps) {
  return (
    <button
      aria-pressed={isActive}
      className={cn(
        'tech-dashboard-stat',
        `tech-dashboard-stat--${accent}`,
        isActive && 'is-active'
      )}
      onClick={onSelect}
      type="button"
    >
      <span className="tech-dashboard-stat__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="tech-dashboard-stat__title">{title}</span>
      <span className="tech-dashboard-stat__hint">{hint}</span>
      <strong className="tech-dashboard-stat__value">{value}</strong>
    </button>
  );
}

interface FilterRecentArgs {
  items: TechnicianTaskListItem[];
  tab: RecentTab;
  priorityId: string;
  searchTerm: string;
  now: Date;
}

function filterRecentItems({
  items,
  tab,
  priorityId,
  searchTerm,
  now
}: FilterRecentArgs) {
  const trimmedSearch = searchTerm.trim().toLowerCase();
  const priorityFilter = priorityId.trim();

  return items.filter((item) => {
    if (tab === 'OVERDUE') {
      if (!isOverdue({ dueAt: item.dueAt, statusCode: item.status, now })) {
        return false;
      }
    } else if (tab !== 'ALL' && item.status !== tab) {
      return false;
    }

    if (priorityFilter) {
      const itemPriorityId = String(
        item.priority?.id ?? item.reportedPriority?.id ?? ''
      );
      if (itemPriorityId !== priorityFilter) {
        return false;
      }
    }

    if (trimmedSearch) {
      const haystack = [item.ticketNo, item.title, item.location.name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(trimmedSearch)) {
        return false;
      }
    }

    return true;
  });
}

interface BannerCopyArgs {
  assignedCount: number;
  inProgressCount: number;
  overdueCount: number;
  overdueItems: TechnicianTaskListItem[];
}

function buildBannerCopy({
  assignedCount,
  inProgressCount,
  overdueCount,
  overdueItems
}: BannerCopyArgs) {
  if (overdueCount > 0) {
    const firstOverdue = overdueItems[0];
    const location = firstOverdue?.location?.name;
    const tasksWord = overdueCount === 1 ? 'task is' : 'tasks are';
    const detail = location
      ? ` Start with the overdue ticket in ${location}.`
      : ' Resolve the overdue tickets first to keep work on schedule.';
    return `${overdueCount} ${tasksWord} past due and need immediate action.${detail}`;
  }

  if (assignedCount > 0) {
    const noun = assignedCount === 1 ? 'request' : 'requests';
    return `${assignedCount} new ${noun} ready to start. Pick the highest priority item to keep momentum.`;
  }

  if (inProgressCount > 0) {
    const noun = inProgressCount === 1 ? 'task' : 'tasks';
    return `${inProgressCount} ${noun} in progress. Capture work logs and evidence as you complete each step.`;
  }

  return 'All assignments are on schedule. Check back soon for new work or close out completed jobs.';
}

interface PriorityCopyArgs {
  overdueCount: number;
  assignedCount: number;
  inProgressCount: number;
}

function buildPriorityCopy({
  overdueCount,
  assignedCount,
  inProgressCount
}: PriorityCopyArgs) {
  const fragments: string[] = [];

  if (overdueCount > 0) {
    fragments.push(`${overdueCount} overdue ${overdueCount === 1 ? 'task' : 'tasks'}`);
  }
  if (inProgressCount > 0) {
    fragments.push(
      `${inProgressCount} in progress ${inProgressCount === 1 ? 'task' : 'tasks'}`
    );
  }
  if (assignedCount > 0) {
    fragments.push(
      `${assignedCount} newly assigned ${assignedCount === 1 ? 'request' : 'requests'}`
    );
  }

  if (fragments.length === 0) {
    return 'No urgent items in your queue right now.';
  }

  return `${joinWithAnd(fragments)} ready for action.`;
}

function joinWithAnd(parts: string[]) {
  if (parts.length <= 1) {
    return parts.join('');
  }
  if (parts.length === 2) {
    return `${parts[0]} and ${parts[1]}`;
  }
  const head = parts.slice(0, -1).join(', ');
  return `${head}, and ${parts[parts.length - 1]}`;
}

function formatDueDate(value: string | undefined, now: Date) {
  if (!value) {
    return '—';
  }
  const due = new Date(value);
  if (Number.isNaN(due.getTime())) {
    return '—';
  }
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round(
    (startOfDay(due) - startOfDay(now)) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(due);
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

function BoltIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <rect x="6" y="4" width="12" height="17" rx="2" />
      <path d="M9 4h6v3H9z" />
      <path d="M9 11h6M9 15h4" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M14 6.5a4 4 0 0 1 5.5 5.5l-9.6 9.6a2 2 0 0 1-2.8-2.8L11.5 15" />
      <path d="M9 11 4.5 6.5" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5L16 9.5" />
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

function ListIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <path d="M4 6h16M4 12h16M4 18h10" />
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

function ClockIcon() {
  return (
    <svg aria-hidden="true" {...ICON_PROPS}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
