import type { ManagerRequestDetail } from '@/features/requests/types/request.types';

export interface EligibleTechnician {
  id: string;
  username: string;
  fullName: string;
  activeAssignmentCount: number;
}

export interface AssignRequestPayload {
  technicianId: number;
  assignmentNote?: string;
}

export interface ReassignRequestPayload {
  technicianId: number;
  reason: string;
}

export interface AssignmentMutationInput<TPayload> {
  requestId: string;
  payload: TPayload;
}

export type AssignmentMutationResult = ManagerRequestDetail;
