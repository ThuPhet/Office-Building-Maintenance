import type { RequestStatusCode } from '../../../common/constants/request-statuses.constant';
import type { TechnicianWorkloadBand } from './technicians-query.dto';

export interface TechnicianListItemDto {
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

export interface TechniciansResponseDto {
  items: TechnicianListItemDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface TechnicianAssignmentDto {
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

export interface TechnicianRecentCompletedDto {
  id: string;
  ticketNo: string;
  title: string;
  resolvedAt: string;
  priority?: {
    id: string;
    code: string;
    name: string;
  };
}

export interface TechnicianProfileDto {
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
  activeAssignments: TechnicianAssignmentDto[];
  recentCompleted: TechnicianRecentCompletedDto[];
}
