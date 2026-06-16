import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { TriagePanel } from '@/features/triage/components/triage-panel';
import { useTriageRequest } from '@/features/triage/hooks/use-triage-request';

vi.mock('@/features/master-data/hooks/use-categories', () => ({
  useCategories: () => ({
    data: [{ id: '2', code: 'HVAC', name: 'HVAC' }],
    isLoading: false
  })
}));

vi.mock('@/features/master-data/hooks/use-priorities', () => ({
  usePriorities: () => ({
    data: [{ id: '2', code: 'HIGH', name: 'High' }],
    isLoading: false
  })
}));

vi.mock('@/features/triage/hooks/use-triage-request', () => ({
  useTriageRequest: vi.fn()
}));

describe('TriagePanel', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('keeps submit disabled until required fields are present', () => {
    vi.mocked(useTriageRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useTriageRequest>);

    render(<TriagePanel request={createManagerDetail()} />);

    expect(screen.getByRole('button', { name: /save triage/i })).toBeDisabled();
  });

  it('shows an inline error for a past due date before submit reaches API', async () => {
    const user = userEvent.setup();
    const mutateAsync = vi.fn();
    vi.mocked(useTriageRequest).mockReturnValue({
      mutateAsync,
      isPending: false
    } as unknown as ReturnType<typeof useTriageRequest>);

    render(<TriagePanel request={createManagerDetail()} />);

    await user.selectOptions(screen.getByLabelText(/category/i), '2');
    await user.selectOptions(screen.getByLabelText(/priority/i), '2');
    await user.type(screen.getByLabelText(/due date/i), '2026-01-01T10:00');
    await user.click(screen.getByRole('button', { name: /save triage/i }));

    expect(await screen.findByText(/due date must be in the future/i)).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('renders disabled banner when canTriage is false', () => {
    vi.mocked(useTriageRequest).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useTriageRequest>);

    render(
      <TriagePanel
        request={createManagerDetail({
          permissions: {
            canTriage: false,
            canReject: true,
            canAssign: true,
            canReassign: false,
            canClose: false,
            canReopen: false
          },
          status: 'InReview'
        })}
      />
    );

    expect(screen.getByText(/triage is not available/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save triage/i })).not.toBeInTheDocument();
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
    },
    ...overrides
  };
}
