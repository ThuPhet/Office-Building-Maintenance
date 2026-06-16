import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { managerRequestDetailQueryKey } from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { useRejectRequest } from '@/features/triage/hooks/use-reject-request';

import { rejectRequest } from '../../api/reject.api';

vi.mock('../../api/reject.api', () => ({
  rejectRequest: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useRejectRequest', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('updates manager detail cache and invalidates manager queue after success', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
      }
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const updatedRequest = createManagerDetail();

    vi.mocked(rejectRequest).mockResolvedValue(updatedRequest);

    const { result } = renderHook(() => useRejectRequest(), {
      wrapper: createWrapper(queryClient)
    });

    await act(async () => {
      await result.current.mutateAsync({
        requestId: '100',
        reason: 'Duplicate of REQ-2026-000003'
      });
    });

    expect(rejectRequest).toHaveBeenCalledWith(
      '100',
      'Duplicate of REQ-2026-000003'
    );
    expect(queryClient.getQueryData(managerRequestDetailQueryKey('100'))).toBe(
      updatedRequest
    );
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['manager-queue']
      });
    });
  });
});

function createManagerDetail(): ManagerRequestDetail {
  return {
    id: '100',
    ticketNo: 'REQ-2026-000100',
    title: 'AC broken',
    status: 'Rejected',
    location: { id: '1', code: 'HQ-302', name: 'HQ-302 - Conference Alpha' },
    reportedCategory: { id: '1', code: 'IT', name: 'IT Support' },
    reportedPriority: { id: '1', code: 'MED', name: 'Medium' },
    createdAt: '2026-04-25T08:00:00.000Z',
    attachmentCount: 0,
    requester: {
      id: '1',
      username: 'employee.demo',
      fullName: 'Employee Demo'
    },
    attachments: [],
    statusHistory: [],
    activeAssignment: null,
    assignmentHistory: [],
    permissions: {
      canTriage: false,
      canReject: false,
      canAssign: false,
      canReassign: false,
      canClose: false,
      canReopen: false
    }
  };
}
