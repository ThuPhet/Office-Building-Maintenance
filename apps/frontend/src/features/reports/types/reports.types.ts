export interface ManagerReportsParams {
  from?: string;
  to?: string;
  locationId?: number;
}

export interface ManagerReports {
  generatedAt: string;
  timeWindow: {
    from: string;
    to: string;
  };
  byCategory: Array<{
    code: string;
    label: string;
    count: number;
    avgResolutionHours: number | null;
  }>;
  byPriority: Array<{
    code: string;
    label: string;
    count: number;
    overdueRate: number;
  }>;
  workload: Array<{
    technicianId: string;
    fullName: string;
    activeCount: number;
    completedInWindow: number;
    onTimeRate: number | null;
  }>;
  sla: {
    totalOpened: number;
    totalClosedOrResolved: number;
    onTimeCount: number;
    onTimeRate: number | null;
    overdueActiveCount: number;
  };
}
