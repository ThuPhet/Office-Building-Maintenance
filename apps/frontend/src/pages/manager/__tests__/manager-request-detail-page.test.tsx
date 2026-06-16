import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { useManagerRequestDetail } from '@/features/requests/hooks/use-manager-request-detail';
import { ManagerRequestDetailPage } from '@/pages/manager/manager-request-detail-page';

vi.mock('@/features/requests/components/attachment-grid', () => ({
  AttachmentGrid: () => <p>Attachment grid mock</p>
}));

vi.mock('@/features/comments/components/comment-thread', () => ({
  CommentThread: () => <p>Comment thread mock</p>
}));

vi.mock('@/features/triage/components/triage-panel', () => ({
  TriagePanel: () => <p>Triage panel mock</p>
}));

vi.mock('@/features/triage/components/reject-modal', () => ({
  RejectModal: () => <button type="button">Reject Request</button>
}));

vi.mock('@/features/assignments/components/assign-panel', () => ({
  AssignPanel: () => <p>Assign panel mock</p>
}));

vi.mock('@/features/assignments/components/reassign-modal', () => ({
  ReassignModal: () => <button type="button">Reassign</button>
}));

vi.mock('@/features/assignments/components/assignment-history-panel', () => ({
  AssignmentHistoryPanel: () => <p>Assignment history mock</p>
}));

vi.mock('@/features/requests/hooks/use-manager-request-detail', () => ({
  useManagerRequestDetail: vi.fn()
}));

describe('ManagerRequestDetailPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders request sections and role-specific actions from permissions', () => {
    vi.mocked(useManagerRequestDetail).mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      data: {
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
        attachments: [],
        statusHistory: [],
        activeAssignment: null,
        assignmentHistory: [],
        permissions: {
          canTriage: true,
          canReject: true,
          canAssign: false,
          canReassign: false,
          canClose: false,
          canReopen: false
        }
      }
    } as unknown as ReturnType<typeof useManagerRequestDetail>);

    render(
      <MemoryRouter initialEntries={['/manager/requests/100']}>
        <Routes>
          <Route
            path="/manager/requests/:requestId"
            element={<ManagerRequestDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/request information/i)).toBeInTheDocument();
    expect(screen.getByText(/attachment grid mock/i)).toBeInTheDocument();
    expect(screen.getByText(/triage panel mock/i)).toBeInTheDocument();
    expect(screen.getByText(/assign panel mock/i)).toBeInTheDocument();
    expect(screen.getByText(/assignment history mock/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject request/i })).toBeInTheDocument();
    expect(screen.getByText(/comment thread mock/i)).toBeInTheDocument();
  });

  it('hides reject action when canReject is false', () => {
    vi.mocked(useManagerRequestDetail).mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      data: {
        id: '100',
        ticketNo: 'REQ-2026-000100',
        title: 'AC broken',
        status: 'Rejected',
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
          canClose: false,
          canReopen: false
        }
      }
    } as unknown as ReturnType<typeof useManagerRequestDetail>);

    render(
      <MemoryRouter initialEntries={['/manager/requests/100']}>
        <Routes>
          <Route
            path="/manager/requests/:requestId"
            element={<ManagerRequestDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /reject request/i })).not.toBeInTheDocument();
  });
});
