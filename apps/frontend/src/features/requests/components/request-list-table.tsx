import { Link, useNavigate } from 'react-router-dom';

import { PriorityChip } from '@/shared/ui/priority-chip';
import { StatusBadge } from '@/shared/ui/status-badge';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingSkeleton
} from '@/shared/ui';
import { formatDateTime } from '@/shared/lib/format';

import type { RequestListItem } from '../types/request.types';

interface RequestListTableProps {
  items: RequestListItem[];
  isFiltered: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function RequestListTable({
  isError,
  isFiltered,
  isLoading,
  items,
  onRetry
}: RequestListTableProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return <LoadingSkeleton className="employee-requests-table-shell" lines={8} />;
  }

  if (isError) {
    return (
      <ErrorState
        action={
          <Button onClick={onRetry} type="button">
            Retry
          </Button>
        }
        description="The request list could not be loaded."
        title="Unable to load requests"
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        description={
          isFiltered
            ? 'No requests match this filter.'
            : 'Create a request to start tracking maintenance progress.'
        }
        title={isFiltered ? 'No matching requests' : 'No requests yet'}
        action={
          !isFiltered ? (
            <Link className="ui-button ui-button--primary" to="/employee/requests/new">
              Create your first request
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <DataTable<RequestListItem>
      className="employee-requests-table-shell"
      columns={[
        {
          key: 'ticket',
          header: 'Ticket',
          render: (item) => (
            <Link className="text-link employee-ticket-link" to={`/employee/requests/${item.id}`}>
              {item.ticketNo}
            </Link>
          )
        },
        {
          key: 'request',
          header: 'Request',
          render: (item) => (
            <div className="employee-request-cell">
              <strong>{item.title}</strong>
              <span>{item.reportedCategory?.name ?? 'Uncategorized'}</span>
            </div>
          )
        },
        {
          key: 'priority',
          header: 'Priority',
          render: (item) => (
            <PriorityChip
              code={item.reportedPriority?.code}
              label={item.reportedPriority?.name ?? 'Not set'}
            />
          )
        },
        {
          key: 'status',
          header: 'Status',
          render: (item) => <StatusBadge status={item.status} />
        },
        {
          key: 'location',
          header: 'Location',
          render: (item) => item.location.name
        },
        {
          key: 'created',
          header: 'Created',
          render: (item) => formatDateTime(item.createdAt)
        },
        {
          key: 'attachments',
          header: 'Files',
          render: (item) => item.attachmentCount
        },
        {
          key: 'action',
          header: 'Action',
          render: (item) => (
            <Button
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/employee/requests/${item.id}`);
              }}
              type="button"
              variant="ghost"
            >
              View
            </Button>
          )
        }
      ]}
      items={items}
      onRowOpen={(item) => navigate(`/employee/requests/${item.id}`)}
      rowKey={(item) => item.id}
      tableClassName="employee-requests-table"
    />
  );
}
