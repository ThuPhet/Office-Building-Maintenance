import { apiClient } from '@/shared/lib/api-client';

import type {
  AssignRequestPayload,
  AssignmentMutationResult,
  EligibleTechnician,
  ReassignRequestPayload
} from '../types/assignment.types';

export function listEligibleTechnicians() {
  return apiClient<EligibleTechnician[]>('/manager/technicians/eligible');
}

export function assignRequest(
  requestId: string,
  payload: AssignRequestPayload
) {
  return apiClient<AssignmentMutationResult>(
    `/manager/requests/${requestId}/assignments`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}

export function reassignRequest(
  requestId: string,
  payload: ReassignRequestPayload
) {
  return apiClient<AssignmentMutationResult>(
    `/manager/requests/${requestId}/reassign`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}
