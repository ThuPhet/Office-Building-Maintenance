import { apiClient, apiClientBlob } from '@/shared/lib/api-client';
import { toQueryString } from '@/shared/lib/query-string';

import type {
  CreateRequestInput,
  CreateRequestResponse,
  ManagerQueueParams,
  ManagerQueueResponse,
  ManagerRequestDetail,
  RequestDetail,
  RequestListParams,
  RequestListResponse,
  TechnicianTaskDetail,
  TechnicianTaskListParams,
  TechnicianTaskListResponse
} from '../types/request.types';

export function createRequest(input: CreateRequestInput) {
  const formData = new FormData();

  formData.append('payload', JSON.stringify(input.payload));
  input.files.forEach((file) => formData.append('files', file));

  return apiClient<CreateRequestResponse>('/requests', {
    method: 'POST',
    body: formData
  });
}

export function listMyRequests(params: RequestListParams) {
  return apiClient<RequestListResponse>(
    `/employee/requests${toQueryString(params)}`
  );
}

export function getMyRequest(id: string) {
  return apiClient<RequestDetail>(`/employee/requests/${id}`);
}

export function listManagerQueue(params: ManagerQueueParams) {
  return apiClient<ManagerQueueResponse>(
    `/manager/queue${toQueryString(params)}`
  );
}

export function getManagerRequest(id: string) {
  return apiClient<ManagerRequestDetail>(`/manager/requests/${id}`);
}

export function listMyTasks(params: TechnicianTaskListParams) {
  return apiClient<TechnicianTaskListResponse>(
    `/technician/assignments${toQueryString(params)}`
  );
}

export function getMyTask(id: string) {
  return apiClient<TechnicianTaskDetail>(`/technician/assignments/${id}`);
}

export function getMyRequestAttachmentBlob(url: string) {
  return apiClientBlob(url);
}
