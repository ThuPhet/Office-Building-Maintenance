import type { RequestStatusCode } from '@/shared/constants/request-statuses';
import type { ManagerRequestListItem } from '@/features/requests/types/request.types';

export type AssignmentScope = 'active' | 'any';
export type ManagerRequestSort = 'createdAt' | 'dueAt' | 'priority';

export interface ManagerAllRequestsParams {
  status?: RequestStatusCode[];
  priorityId?: number;
  categoryId?: number;
  locationId?: number;
  technicianId?: number;
  assignmentScope?: AssignmentScope;
  from?: string;
  to?: string;
  overdue?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
  sort?: ManagerRequestSort;
}

export interface ManagerAllRequestsResponse {
  items: ManagerRequestListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
