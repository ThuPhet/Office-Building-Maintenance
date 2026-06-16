import { apiClient } from '@/shared/lib/api-client';
import { toQueryString } from '@/shared/lib/query-string';

import type {
  TechnicianListParams,
  TechnicianProfile,
  TechniciansResponse
} from '../types/technician.types';

export function listTechnicians(params: TechnicianListParams) {
  return apiClient<TechniciansResponse>(
    `/manager/technicians${toQueryString(params)}`
  );
}

export function getTechnicianProfile(id: string) {
  return apiClient<TechnicianProfile>(`/manager/technicians/${id}`);
}

export function getMyTechnicianProfile() {
  return apiClient<TechnicianProfile>('/technician/profile');
}
