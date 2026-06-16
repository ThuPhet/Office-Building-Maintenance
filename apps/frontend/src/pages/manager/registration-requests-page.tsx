import { useState } from 'react';

import { usePendingRegistrations } from '@/features/registration/hooks/use-pending-registrations';
import type { RegistrationStatus } from '@/features/registration/types/registration.types';
import { Button, ErrorState, Input, LoadingSkeleton } from '@/shared/ui';
import { RegistrationRequestList } from '@/features/registration/components/registration-request-list';

const statusFilters: RegistrationStatus[] = [
  'PendingApproval',
  'Approved',
  'Rejected'
];

const statusLabels: Record<RegistrationStatus, string> = {
  PendingApproval: 'Pending approval',
  Approved: 'Approved',
  Rejected: 'Rejected'
};

export function RegistrationRequestsPage() {
  const [status, setStatus] =
    useState<RegistrationStatus>('PendingApproval');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = usePendingRegistrations({
    status,
    search: search.trim() || undefined,
    page,
    pageSize: 10
  });

  return (
    <section className="feature-page">
      <div className="feature-page__header">
        <div>
          <p className="eyebrow">manager review</p>
          <h2>Registration requests</h2>
          <p>Review Employee and Technician account requests.</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="segmented-control" aria-label="Registration status">
          {statusFilters.map((nextStatus) => (
            <button
              className={nextStatus === status ? 'is-active' : ''}
              key={nextStatus}
              onClick={() => {
                setStatus(nextStatus);
                setPage(1);
              }}
              type="button"
            >
              {statusLabels[nextStatus]}
            </button>
          ))}
        </div>
        <Input
          aria-label="Search registration requests"
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search name, username, or email"
          value={search}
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
          description="The registration request list could not be loaded."
          title="Unable to load requests"
        />
      ) : (
        <>
          <RegistrationRequestList items={query.data?.items ?? []} />
          <div className="pagination-bar">
            <span>
              Page {query.data?.meta.page ?? page} of{' '}
              {query.data?.meta.totalPages ?? 1}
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
              <Button
                disabled={page >= (query.data?.meta.totalPages ?? 1)}
                onClick={() => setPage((current) => current + 1)}
                type="button"
                variant="ghost"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
