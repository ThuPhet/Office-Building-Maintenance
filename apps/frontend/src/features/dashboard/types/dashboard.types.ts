import type { RequestStatusCode } from '@/shared/constants/request-statuses';

export interface DashboardCount {
  code: string;
  label: string;
  count: number;
}

export interface DashboardSlaAlert {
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

export interface ManagerDashboard {
  countsByStatus: DashboardCount[];
  countsByPriority: DashboardCount[];
  overdueCount: number;
  slaAlerts: DashboardSlaAlert[];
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

export interface ManagerDashboardParams {
  from?: string;
  to?: string;
  locationId?: number;
}
