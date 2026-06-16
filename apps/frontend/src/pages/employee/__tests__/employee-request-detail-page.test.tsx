import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { EmployeeRequestDetailPage } from '@/pages/employee/employee-request-detail-page';

import { useMyRequestDetail } from '@/features/requests/hooks/use-my-request-detail';

vi.mock('@/features/requests/components/attachment-grid', () => ({
  AttachmentGrid: () => <p>Attachment grid mock</p>
}));

vi.mock('@/features/comments/components/comment-thread', () => ({
  CommentThread: () => <p>Comment thread mock</p>
}));

vi.mock('@/features/requests/hooks/use-my-request-detail', () => ({
  useMyRequestDetail: vi.fn()
}));

describe('EmployeeRequestDetailPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders timeline entries in chronological order', () => {
    const mockedUseMyRequestDetail = vi.mocked(useMyRequestDetail);

    mockedUseMyRequestDetail.mockReturnValue(
      {
        isLoading: false,
        isError: false,
        error: null,
        refetch: vi.fn(),
        data: {
          id: '100',
          ticketNo: 'REQ-2026-000100',
          title: 'Laptop charger broken',
          status: 'InReview',
          location: { id: '1', code: 'HQ-215', name: 'HQ-215 - Open Workspace' },
          reportedCategory: { id: '1', code: 'IT', name: 'IT Support' },
          reportedPriority: { id: '2', code: 'MED', name: 'Medium' },
          createdAt: '2026-04-25T08:00:00.000Z',
          attachmentCount: 0,
          requester: {
            id: '1',
            username: 'employee.demo',
            fullName: 'Employee Demo'
          },
          attachments: [],
          statusHistory: [
            {
              id: '1',
              fromStatus: undefined,
              toStatus: 'Submitted',
              changedByUser: {
                id: '1',
                username: 'employee.demo',
                fullName: 'Employee Demo'
              },
              note: 'Request submitted',
              changedAt: '2026-04-25T08:00:00.000Z'
            },
            {
              id: '2',
              fromStatus: 'Submitted',
              toStatus: 'InReview',
              changedByUser: {
                id: '3',
                username: 'manager.demo',
                fullName: 'Manager Demo'
              },
              note: 'Manager triage started',
              changedAt: '2026-04-25T09:00:00.000Z'
            }
          ]
        }
      } as unknown as ReturnType<typeof useMyRequestDetail>
    );

    render(
      <MemoryRouter initialEntries={['/employee/requests/100']}>
        <Routes>
          <Route
            path="/employee/requests/:requestId"
            element={<EmployeeRequestDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    );

    const firstEntry = screen.getByText(/request submitted by/i);
    const secondEntry = screen.getByText(/manager triage started by/i);

    expect(firstEntry.compareDocumentPosition(secondEntry)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
});
