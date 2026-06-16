import { render, screen } from '@testing-library/react';

import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';
import { WorkActionPanel } from '../work-action-panel';
import { useAddWorkLog } from '../../hooks/use-add-work-log';
import { useResolveTask } from '../../hooks/use-resolve-task';

vi.mock('../../hooks/use-add-work-log', () => ({
  useAddWorkLog: vi.fn()
}));

vi.mock('../../hooks/use-resolve-task', () => ({
  useResolveTask: vi.fn()
}));

describe('WorkActionPanel', () => {
  beforeEach(() => {
    vi.mocked(useAddWorkLog).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useAddWorkLog>);
    vi.mocked(useResolveTask).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false
    } as unknown as ReturnType<typeof useResolveTask>);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders work buttons from technician permissions', () => {
    render(<WorkActionPanel request={createTechnicianDetail()} />);

    expect(screen.getByRole('button', { name: /start work/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add work log/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /put on hold/i })).not.toBeInTheDocument();
  });

  it('shows a disabled explanation when no actions are available', () => {
    render(
      <WorkActionPanel
        request={createTechnicianDetail({
          status: 'Resolved',
          permissions: {
            canStartWork: false,
            canPutOnHold: false,
            canResumeWork: false,
            canAddWorkLog: false,
            canUploadEvidence: false,
            canResolve: false
          }
        })}
      />
    );

    expect(screen.getByText(/current status is resolved/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add work log/i })).not.toBeInTheDocument();
  });
});

export function createTechnicianDetail(
  overrides: Partial<TechnicianTaskDetail> = {}
): TechnicianTaskDetail {
  return {
    id: '100',
    ticketNo: 'REQ-2026-000100',
    title: 'AC broken',
    status: 'Assigned',
    location: { id: '1', code: 'HQ-302', name: 'HQ-302 - Conference Alpha' },
    reportedCategory: { id: '1', code: 'HVAC', name: 'HVAC' },
    reportedPriority: { id: '1', code: 'HIGH', name: 'High' },
    createdAt: '2026-04-25T08:00:00.000Z',
    attachmentCount: 0,
    requester: {
      id: '1',
      username: 'employee.demo',
      fullName: 'Employee Demo'
    },
    attachments: [],
    statusHistory: [],
    activeAssignment: {
      id: '77',
      technician: {
        id: '2',
        username: 'technician.demo',
        fullName: 'Technician Demo'
      },
      assignedBy: {
        id: '3',
        username: 'manager.demo',
        fullName: 'Manager Demo'
      },
      assignedAt: '2026-04-25T09:00:00.000Z',
      isActive: true
    },
    permissions: {
      canStartWork: true,
      canPutOnHold: false,
      canResumeWork: false,
      canAddWorkLog: true,
      canUploadEvidence: true,
      canResolve: false
    },
    workLogs: [],
    evidence: [],
    ...overrides
  };
}
