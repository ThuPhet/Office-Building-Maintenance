import type { TechnicianTaskDetail } from '@/features/requests/types/request.types';

export type WorkStatusTransition =
  | 'START_WORK'
  | 'PUT_ON_HOLD'
  | 'RESUME_WORK';

export interface AddWorkLogPayload {
  logNote: string;
  statusTransition?: WorkStatusTransition;
  timeSpentMinutes?: number;
}

export interface ResolveTaskPayload {
  completionNote: string;
}

export interface WorkLogMutationInput<TPayload> {
  requestId: string;
  payload: TPayload;
}

export type WorkLogMutationResult = TechnicianTaskDetail;
