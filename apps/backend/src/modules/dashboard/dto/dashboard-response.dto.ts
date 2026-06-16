import type { RequestStatusCode } from '../../../common/constants/request-statuses.constant';

export interface DashboardCountDto {
  code: string;
  label: string;
  count: number;
}

export interface DashboardSlaAlertDto {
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

export interface ManagerDashboardDto {
  countsByStatus: DashboardCountDto[];
  countsByPriority: DashboardCountDto[];
  overdueCount: number;
  slaAlerts: DashboardSlaAlertDto[];
  drilldown: {
    base: string;
    overdue: string;
    byStatus: Record<string, string>;
    byPriority: Record<string, string>;
  };
  filters: {
    from?: string;
    to?: string;
    locationId?: string;
  };
}
