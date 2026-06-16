import { Button } from './button';

interface PaginationBarProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  onPageChange,
  page,
  pageSize,
  total,
  totalPages
}: PaginationBarProps) {
  const visibleStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const visibleEnd = Math.min(total, page * pageSize);

  return (
    <div className="pagination-bar">
      <span>
        Showing {visibleStart}-{visibleEnd} of {total} records.
      </span>
      <div>
        <Button
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          type="button"
          variant="ghost"
        >
          Previous
        </Button>
        <span className="pagination-page">{page}</span>
        <Button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          type="button"
          variant="ghost"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
