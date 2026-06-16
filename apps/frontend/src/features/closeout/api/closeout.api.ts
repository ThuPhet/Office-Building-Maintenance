import { apiClient } from '@/shared/lib/api-client';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import type { CloseRequestPayload, ReopenRequestPayload } from '../types/closeout.types';

export function closeRequest(requestId: string, payload: CloseRequestPayload) {
  return apiClient<ManagerRequestDetail>(`/manager/requests/${requestId}/close`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function reopenRequest(requestId: string, payload: ReopenRequestPayload) {
  return apiClient<ManagerRequestDetail>(
    `/manager/requests/${requestId}/reopen`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}
