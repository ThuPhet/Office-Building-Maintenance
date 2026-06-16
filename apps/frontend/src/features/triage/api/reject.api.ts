import { apiClient } from '@/shared/lib/api-client';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';

export function rejectRequest(requestId: string, reason: string) {
  return apiClient<ManagerRequestDetail>(
    `/manager/requests/${requestId}/reject`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reason })
    }
  );
}
