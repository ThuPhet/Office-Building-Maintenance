import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { useManagerQueue } from '@/features/requests/hooks/use-manager-queue';
import { ManagerQueuePage } from '@/pages/manager/manager-queue-page';

vi.mock('@/features/master-data/hooks/use-priorities', () => ({
  usePriorities: () => ({
    data: [{ id: '2', code: 'HIGH', name: 'High' }],
    isLoading: false
  })
}));

vi.mock('@/features/master-data/hooks/use-locations', () => ({
  useLocations: () => ({
    data: [
      {
        id: '1',
        floorNo: 3,
        roomCode: 'HQ-302',
        roomName: 'Conference Alpha'
      }
    ],
    isLoading: false
  })
}));

vi.mock('@/features/requests/hooks/use-manager-queue', () => ({
  useManagerQueue: vi.fn()
}));

describe('ManagerQueuePage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('uses Submitted as the default filter and navigates from row action', async () => {
    const user = userEvent.setup();
    vi.mocked(useManagerQueue).mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: '100',
            ticketNo: 'REQ-2026-000100',
            title: 'AC broken',
            status: 'Submitted',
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
            updatedAt: '2026-04-25T08:00:00.000Z'
          }
        ],
        meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
      }
    } as unknown as ReturnType<typeof useManagerQueue>);

    render(
      <MemoryRouter initialEntries={['/manager/queue']}>
        <Routes>
          <Route path="/manager/queue" element={<ManagerQueuePage />} />
          <Route path="/manager/requests/:requestId" element={<p>Detail route</p>} />
        </Routes>
      </MemoryRouter>
    );

    expect(useManagerQueue).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Submitted' })
    );
    await user.click(screen.getByRole('button', { name: /^View$/i }));
    expect(await screen.findByText(/detail route/i)).toBeInTheDocument();
  });

  it('renders empty state when queue has no matches', () => {
    vi.mocked(useManagerQueue).mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        items: [],
        meta: { page: 1, pageSize: 10, total: 0, totalPages: 1 }
      }
    } as unknown as ReturnType<typeof useManagerQueue>);

    render(
      <MemoryRouter>
        <ManagerQueuePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/no requests found/i)).toBeInTheDocument();
  });
});
