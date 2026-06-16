import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { managerRequestDetailQueryKey } from '@/features/requests/hooks/use-manager-request-detail';
import { technicianTaskDetailQueryKey } from '@/features/requests/hooks/use-my-task-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { reopenRequest } from '../../api/closeout.api';
import { useReopenRequest } from '../use-reopen-request';

vi.mock('../../api/closeout.api', () => ({
  reopenRequest: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useReopenRequest', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('updates manager detail cache and invalidates affected role caches', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
      }
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const updatedRequest = createManagerDetail({ status: 'InProgress' });

    vi.mocked(reopenRequest).mockResolvedValue(updatedRequest);

    const { result } = renderHook(() => useReopenRequest(), {
      wrapper: createWrapper(queryClient)
    });

    await act(async () => {
      await result.current.mutateAsync({
        requestId: '100',
        payload: { reason: 'Need additional verification' }
      });
    });

    expect(reopenRequest).toHaveBeenCalledWith('100', {
      reason: 'Need additional verification'
    });
    expect(queryClient.getQueryData(managerRequestDetailQueryKey('100'))).toBe(
      updatedRequest
    );
    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['manager-queue']
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['employee-requests']
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: technicianTaskDetailQueryKey('100')
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['technician-tasks']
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
    status: 'Resolved',
    location: { id: '1', code: 'HQ-302', name: 'HQ-302 - Conference Alpha' },
    reportedCategory: { id: '1', code: 'HVAC', name: 'HVAC' },
    reportedPriority: { id: '2', code: 'HIGH', name: 'High' },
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
      canClose: true,
      canReopen: true
    },
    ...overrides
  };
}
