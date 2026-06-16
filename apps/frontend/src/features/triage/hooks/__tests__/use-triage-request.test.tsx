import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { managerRequestDetailQueryKey } from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { useTriageRequest } from '@/features/triage/hooks/use-triage-request';

import { triageRequest } from '../../api/triage.api';

vi.mock('../../api/triage.api', () => ({
  triageRequest: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useTriageRequest', () => {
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
    const updatedRequest = createManagerDetail({ status: 'InReview' });
    const payload = {
      categoryId: 2,
      priorityId: 2,
      dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      note: 'Sent to facility team'
    };

    vi.mocked(triageRequest).mockResolvedValue(updatedRequest);

    const { result } = renderHook(() => useTriageRequest(), {
      wrapper: createWrapper(queryClient)
    });

    await act(async () => {
      await result.current.mutateAsync({ requestId: '100', payload });
    });

    expect(triageRequest).toHaveBeenCalledWith('100', payload);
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

function createManagerDetail(
  overrides: Partial<ManagerRequestDetail> = {}
): ManagerRequestDetail {
  return {
    id: '100',
    ticketNo: 'REQ-2026-000100',
    title: 'AC broken',
    status: 'Submitted',
    location: { id: '1', code: 'HQ-302', name: 'HQ-302 - Conference Alpha' },
    reportedCategory: { id: '1', code: 'IT', name: 'IT Support' },
    reportedPriority: { id: '1', code: 'MED', name: 'Medium' },
    category: { id: '2', code: 'HVAC', name: 'HVAC' },
    priority: { id: '2', code: 'HIGH', name: 'High' },
    createdAt: '2026-04-25T08:00:00.000Z',
    dueAt: '2026-04-26T08:00:00.000Z',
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
      canReject: true,
      canAssign: true,
      canReassign: false,
      canClose: false,
      canReopen: false
    },
    ...overrides
  };
}
