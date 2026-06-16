import { Link, useSearchParams } from 'react-router-dom';

import { RequestListTable } from '@/features/requests/components/request-list-table';
import { useMyRequests } from '@/features/requests/hooks/use-my-requests';
import {
  REQUEST_STATUS_DEFINITIONS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { Button } from '@/shared/ui';

const statusFilters: Array<RequestStatusCode | undefined> = [
  undefined,
  ...Object.keys(REQUEST_STATUS_DEFINITIONS)
] as Array<RequestStatusCode | undefined>;
const PAGE_SIZE = 10;

export function EmployeeRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get('status'));
  const page = parsePage(searchParams.get('page'));
  const query = useMyRequests({ status, page, pageSize: PAGE_SIZE });

  function updateStatus(nextStatus: RequestStatusCode | undefined) {
    const next = new URLSearchParams(searchParams);

    if (nextStatus) {
      next.set('status', nextStatus);
    } else {
      next.delete('status');
    }

    next.set('page', '1');
    setSearchParams(next);
  }

  function updatePage(nextPage: number) {
    const next = new URLSearchParams(searchParams);

    next.set('page', String(Math.max(1, nextPage)));
    setSearchParams(next);
  }

  return (
    <section className="feature-page request-page employee-requests-page">
      <div className="feature-page__header employee-requests-page__header">
        <div>
          <h2>My Requests</h2>
          <p>Track submitted maintenance requests and their current status.</p>
          {query.data ? (
            <span className="employee-requests-page__summary">
              {query.data.meta.total} request
              {query.data.meta.total === 1 ? '' : 's'} in your workspace
            </span>
          ) : null}
        </div>
        <Link className="ui-button ui-button--primary" to="/employee/requests/new">
          Create new request
        </Link>
      </div>

      <div className="filter-bar employee-requests-page__filters">
        <div className="segmented-control request-status-tabs" aria-label="Request status">
          {statusFilters.map((nextStatus) => (
            <button
              className={nextStatus === status ? 'is-active' : ''}
              key={nextStatus ?? 'All'}
              onClick={() => {
                updateStatus(nextStatus);
              }}
              type="button"
            >
              {nextStatus
                ? REQUEST_STATUS_DEFINITIONS[nextStatus].label
                : 'All'}
            </button>
          ))}
        </div>
      </div>

      <RequestListTable
        isError={query.isError}
        isFiltered={Boolean(status)}
        isLoading={query.isLoading}
        items={query.data?.items ?? []}
        onRetry={() => void query.refetch()}
      />

      {query.data ? (
        <div className="pagination-bar employee-requests-page__pagination">
          <span>
            Showing {visibleStart(query.data.meta.page, query.data.meta.pageSize, query.data.meta.total)}
            -
            {visibleEnd(query.data.meta.page, query.data.meta.pageSize, query.data.meta.total)}{' '}
            of {query.data.meta.total} requests.
          </span>
          <div>
            <Button
              disabled={page <= 1}
              onClick={() => updatePage(page - 1)}
              type="button"
              variant="ghost"
            >
              Previous
            </Button>
            <span className="pagination-page">{query.data.meta.page}</span>
            <Button
              disabled={page >= query.data.meta.totalPages}
              onClick={() => updatePage(page + 1)}
              type="button"
              variant="ghost"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function parseStatus(value: string | null): RequestStatusCode | undefined {
  if (value && value in REQUEST_STATUS_DEFINITIONS) {
    return value as RequestStatusCode;
  }

  return undefined;
}

function parsePage(value: string | null) {
  const page = Number(value);

  return Number.isInteger(page) && page > 0 ? page : 1;
}

function visibleStart(page: number, pageSize: number, total: number) {
  return total === 0 ? 0 : (page - 1) * pageSize + 1;
}

function visibleEnd(page: number, pageSize: number, total: number) {
  return Math.min(total, page * pageSize);
}
