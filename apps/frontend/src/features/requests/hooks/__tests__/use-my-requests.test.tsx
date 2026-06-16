import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { PropsWithChildren } from 'react';

import { useMyRequests } from '@/features/requests/hooks/use-my-requests';
import type { RequestListResponse } from '@/features/requests/types/request.types';

import { listMyRequests } from '../../api/requests.api';

vi.mock('../../api/requests.api', () => ({
  listMyRequests: vi.fn()
}));

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useMyRequests', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('requests list data with status filter and pagination params', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false }
      }
    });
    const params = { status: 'Submitted' as const, page: 2, pageSize: 10 };
    const response: RequestListResponse = {
      items: [],
      meta: { page: 2, pageSize: 10, total: 0, totalPages: 1 }
    };
    const mockListMyRequests = vi.mocked(listMyRequests);

    mockListMyRequests.mockResolvedValue(response);

    const { result } = renderHook(() => useMyRequests(params), {
      wrapper: createWrapper(queryClient)
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockListMyRequests).toHaveBeenCalledWith(params);
    expect(result.current.data).toEqual(response);
  });
});
