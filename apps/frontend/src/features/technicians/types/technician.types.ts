import type { RequestStatusCode } from '@/shared/constants/request-statuses';

export type TechnicianWorkloadBand = 'idle' | 'balanced' | 'busy' | 'overloaded';
export type TechnicianSort = 'fullName' | 'activeAssignmentCount' | 'lastAssignedAt';

export interface TechnicianListParams {
  search?: string;
  status?: string;
  workload?: TechnicianWorkloadBand;
  page?: number;
  pageSize?: number;
  sort?: TechnicianSort;
}

export interface TechnicianListItem {
  id: string;
  username: string;
  fullName: string;
  email: string;
  accountStatus: string;
  activeAssignmentCount: number;
  totalAssignmentCount: number;
  lastAssignedAt?: string;
  workloadBand: TechnicianWorkloadBand;
}

export interface TechniciansResponse {
  items: TechnicianListItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface TechnicianAssignment {
  id: string;
  ticketNo: string;
  title: string;
  priority?: {
    id: string;
    code: string;
    name: string;
  };
  status: RequestStatusCode;
  dueAt?: string;
  isOverdue: boolean;
}

export interface TechnicianProfile {
  profile: {
    id: string;
    username: string;
    fullName: string;
    email: string;
    phone?: string;
    avatarUrl?: string;
    accountStatus: string;
    createdAt: string;
    workloadBand: TechnicianWorkloadBand;
  };
  stats: {
    activeAssignmentCount: number;
    completedAssignmentCount: number;
    inProgressAssignmentCount: number;
    overdueAssignmentCount: number;
    completedLast30Days: number;
    averageResolutionHours: number | null;
    onTimeRate: number | null;
  };
  activeAssignments: TechnicianAssignment[];
  recentCompleted: Array<{
    id: string;
    ticketNo: string;
    title: string;
    resolvedAt: string;
    priority?: {
      id: string;
      code: string;
      name: string;
    };
  }>;
}
