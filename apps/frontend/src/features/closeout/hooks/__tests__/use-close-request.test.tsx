import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import { managerRequestDetailQueryKey } from '@/features/requests/hooks/use-manager-request-detail';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { closeRequest } from '../../api/closeout.api';
import { useCloseRequest } from '../use-close-request';

vi.mock('../../api/closeout.api', () => ({
  closeRequest: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useCloseRequest', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('updates manager detail cache and invalidates manager queue after close', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
      }
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const updatedRequest = createManagerDetail({ status: 'Closed' });

    vi.mocked(closeRequest).mockResolvedValue(updatedRequest);

    const { result } = renderHook(() => useCloseRequest(), {
      wrapper: createWrapper(queryClient)
    });

    await act(async () => {
      await result.current.mutateAsync({
        requestId: '100',
        payload: {}
      });
    });

    expect(closeRequest).toHaveBeenCalledWith('100', {});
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
