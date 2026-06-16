import { apiClient } from '@/shared/lib/api-client';

import type {
  CategoryOption,
  LocationOption,
  PriorityOption
} from '../types/master-data.types';

export function listLocations() {
  return apiClient<LocationOption[]>('/master-data/locations');
}

export function listCategories() {
  return apiClient<CategoryOption[]>('/master-data/categories');
}

export function listPriorities() {
  return apiClient<PriorityOption[]>('/master-data/priorities');
}
