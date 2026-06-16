import { apiClient } from '@/shared/lib/api-client';

import type {
  ApproveRegistrationResponse,
  RegisterRequestPayload,
  RegisterRequestResponse,
  RegistrationRequestDetail,
  RegistrationRequestListParams,
  RegistrationRequestListResponse,
  RejectRegistrationResponse
} from '../types/registration.types';

export function registerRequest(
  body: RegisterRequestPayload
): Promise<RegisterRequestResponse> {
  return apiClient<RegisterRequestResponse>('/auth/register-request', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

export function listPendingRegistrations(
  params: RegistrationRequestListParams
): Promise<RegistrationRequestListResponse> {
  return apiClient<RegistrationRequestListResponse>(
    `/manager/registration-requests${toQueryString(params)}`
  );
}

export function getRegistrationRequest(
  id: string
): Promise<RegistrationRequestDetail> {
  return apiClient<RegistrationRequestDetail>(
    `/manager/registration-requests/${id}`
  );
}

export function approveRegistration(
  id: string
): Promise<ApproveRegistrationResponse> {
  return apiClient<ApproveRegistrationResponse>(
    `/manager/registration-requests/${id}/approve`,
    {
      method: 'POST'
    }
  );
}

export function rejectRegistration(
  id: string,
  reason: string
): Promise<RejectRegistrationResponse> {
  return apiClient<RejectRegistrationResponse>(
    `/manager/registration-requests/${id}/reject`,
    {
      method: 'POST',
      body: JSON.stringify({ reason })
    }
  );
}

function toQueryString(params: RegistrationRequestListParams) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  return query ? `?${query}` : '';
}
