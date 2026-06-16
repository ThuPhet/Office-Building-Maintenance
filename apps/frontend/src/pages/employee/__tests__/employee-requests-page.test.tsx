import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { useMyRequests } from '@/features/requests/hooks/use-my-requests';
import type { RequestListResponse } from '@/features/requests/types/request.types';
import { EmployeeRequestsPage } from '@/pages/employee/employee-requests-page';

vi.mock('@/features/requests/hooks/use-my-requests', () => ({
  useMyRequests: vi.fn()
}));

const listResponse: RequestListResponse = {
  items: [
    {
      id: '100',
      ticketNo: 'REQ-2026-000100',
      title: 'Meeting room AC leaking',
      status: 'Submitted',
      location: { id: '1', code: 'HQ-302', name: 'HQ-302 - Conference Alpha' },
      reportedCategory: { id: '1', code: 'HVAC', name: 'HVAC' },
      reportedPriority: { id: '2', code: 'HIGH', name: 'High' },
      createdAt: '2026-04-25T08:00:00.000Z',
      attachmentCount: 2
    }
  ],
  meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
};

function mockMyRequests(data: RequestListResponse = listResponse) {
  vi.mocked(useMyRequests).mockReturnValue({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data
  } as unknown as ReturnType<typeof useMyRequests>);
}

function renderPage(initialEntry = '/employee/requests') {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/employee/requests" element={<EmployeeRequestsPage />} />
        <Route path="/employee/requests/:requestId" element={<p>Detail route</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EmployeeRequestsPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders employee requests and navigates to detail from the row action', async () => {
    const user = userEvent.setup();

    mockMyRequests();
    renderPage();

    expect(screen.getByText('REQ-2026-000100')).toBeInTheDocument();
    expect(screen.getByText('Meeting room AC leaking')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^View$/i }));

    expect(await screen.findByText(/detail route/i)).toBeInTheDocument();
  });

  it('keeps employee list filters in the existing status/page query contract', async () => {
    const user = userEvent.setup();

    mockMyRequests({
      items: [],
      meta: { page: 3, pageSize: 10, total: 0, totalPages: 3 }
    });
    renderPage('/employee/requests?page=3');

    expect(useMyRequests).toHaveBeenCalledWith({
      status: undefined,
      page: 3,
      pageSize: 10
    });

    await user.click(screen.getByRole('button', { name: /in review/i }));

    await waitFor(() => {
      expect(useMyRequests).toHaveBeenLastCalledWith({
        status: 'InReview',
        page: 1,
        pageSize: 10
      });
    });
  });
});
