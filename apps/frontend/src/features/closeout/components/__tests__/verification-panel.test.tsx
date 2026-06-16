import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';

import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { VerificationPanel } from '../verification-panel';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('VerificationPanel', () => {
  it('renders close and reopen actions from backend permissions', () => {
    render(<VerificationPanel request={createManagerDetail()} />, {
      wrapper: createWrapper()
    });

    expect(screen.getByRole('button', { name: /close request/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reopen request/i })).toBeInTheDocument();
  });

  it('does not render closeout buttons when permissions are false', () => {
    render(
      <VerificationPanel
        request={createManagerDetail({
          permissions: {
            canTriage: false,
            canReject: false,
            canAssign: false,
            canReassign: false,
            canClose: false,
            canReopen: false
          },
          status: 'InProgress'
        })}
      />,
      { wrapper: createWrapper() }
    );

    expect(screen.queryByRole('button', { name: /close request/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reopen request/i })).not.toBeInTheDocument();
    expect(screen.getByText(/no verification action is available/i)).toBeInTheDocument();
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
