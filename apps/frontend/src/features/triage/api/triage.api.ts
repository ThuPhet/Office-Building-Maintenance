import { apiClient } from '@/shared/lib/api-client';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';

export interface TriageRequestPayload {
  categoryId: number;
  priorityId: number;
  dueAt: string;
  note?: string;
}

export function triageRequest(
  requestId: string,
  payload: TriageRequestPayload
) {
  return apiClient<ManagerRequestDetail>(
    `/manager/requests/${requestId}/triage`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }
  );
}
