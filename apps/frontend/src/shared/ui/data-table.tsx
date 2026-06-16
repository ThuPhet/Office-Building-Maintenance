import type { KeyboardEvent, ReactNode } from 'react';

import { Button } from './button';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { LoadingSkeleton } from './loading-skeleton';
import { cn } from '@/shared/utils/cn';

export interface DataTableColumn<TItem> {
  key: string;
  header: ReactNode;
  render: (item: TItem) => ReactNode;
  className?: string;
}

interface DataTableProps<TItem> {
  columns: DataTableColumn<TItem>[];
  items: TItem[];
  rowKey: (item: TItem) => string;
  onRowOpen?: (item: TItem) => void;
  rowClassName?: (item: TItem) => string | undefined;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  className?: string;
  tableClassName?: string;
}

export function DataTable<TItem>({
  className,
  columns,
  emptyDescription = 'Adjust filters or search terms to find matching rows.',
  emptyTitle = 'No records found',
  errorDescription = 'The table data could not be loaded.',
  errorTitle = 'Unable to load data',
  isError = false,
  isLoading = false,
  items,
  onRetry,
  onRowOpen,
  rowClassName,
  rowKey,
  tableClassName
}: DataTableProps<TItem>) {
  if (isLoading) {
    return <LoadingSkeleton className={className} lines={8} />;
  }

  if (isError) {
    return (
      <ErrorState
        action={
          onRetry ? (
            <Button onClick={onRetry} type="button">
              Retry
            </Button>
          ) : undefined
        }
        description={errorDescription}
        title={errorTitle}
      />
    );
  }

  if (items.length === 0) {
    return <EmptyState description={emptyDescription} title={emptyTitle} />;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>, item: TItem) {
    if (!onRowOpen) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowOpen(item);
    }
  }

  return (
    <div className={cn('data-table-wrap', className)}>
      <table className={cn('data-table', tableClassName)}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th className={column.className} key={column.key}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              className={rowClassName?.(item)}
              key={rowKey(item)}
              onClick={onRowOpen ? () => onRowOpen(item) : undefined}
              onKeyDown={(event) => handleKeyDown(event, item)}
              tabIndex={onRowOpen ? 0 : undefined}
            >
              {columns.map((column) => (
                <td className={column.className} key={column.key}>
                  {column.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
