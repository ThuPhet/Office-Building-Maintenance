import { apiClient } from '@/shared/lib/api-client';

import type {
  AddWorkLogPayload,
  ResolveTaskPayload,
  WorkLogMutationResult
} from '../types/work-log.types';

export function addWorkLog(requestId: string, payload: AddWorkLogPayload) {
  return apiClient<WorkLogMutationResult>(
    `/technician/assignments/${requestId}/work-logs`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}

export function resolveTask(requestId: string, payload: ResolveTaskPayload) {
  return apiClient<WorkLogMutationResult>(
    `/technician/assignments/${requestId}/resolve`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}
