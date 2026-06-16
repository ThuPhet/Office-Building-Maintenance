import { Injectable } from '@nestjs/common';
import { Prisma, type MaintenanceRequest, type PriorityLevel, type RequestStatus } from '@prisma/client';

import {
  REQUEST_STATUS_CODES,
  type RequestStatusCode
} from '../../common/constants/request-statuses.constant';
import { isOverdue, overdueWhere } from '../../common/lib/overdue';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { DashboardQueryDto } from './dto/dashboard-query.dto';
import type { ManagerDashboardDto } from './dto/dashboard-response.dto';

type AlertRecord = MaintenanceRequest & {
  currentStatus: RequestStatus;
  priority?: PriorityLevel | null;
  reportedPriority?: PriorityLevel | null;
};

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getManagerDashboard(
    query: DashboardQueryDto
  ): Promise<ManagerDashboardDto> {
    const now = new Date();
    const baseWhere = this.buildBaseWhere(query);
    const overdueFilter: Prisma.MaintenanceRequestWhereInput = {
      AND: [baseWhere, overdueWhere(now)]
    };

    const [
      statuses,
      priorities,
      statusGroups,
      priorityGroups,
      overdueCount,
      slaAlerts
    ] = await this.prisma.$transaction([
      this.prisma.requestStatus.findMany({
        where: { code: { in: [...REQUEST_STATUS_CODES] } },
        orderBy: { displayOrder: 'asc' }
      }),
      this.prisma.priorityLevel.findMany({
        where: { isActive: true },
        orderBy: { weight: 'asc' }
      }),
      this.prisma.maintenanceRequest.groupBy({
        by: ['currentStatusId'],
        where: baseWhere,
        orderBy: { currentStatusId: 'asc' },
        _count: { id: true }
      }),
      this.prisma.maintenanceRequest.groupBy({
        by: ['priorityId', 'reportedPriorityId'],
        where: baseWhere,
        orderBy: [{ priorityId: 'asc' }, { reportedPriorityId: 'asc' }],
        _count: { id: true }
      }),
      this.prisma.maintenanceRequest.count({
        where: overdueFilter
      }),
      this.prisma.maintenanceRequest.findMany({
        where: overdueFilter,
        include: {
          currentStatus: true,
          priority: true,
          reportedPriority: true
        },
        orderBy: { dueAt: 'asc' },
        take: 10
      })
    ]);

    const statusById = new Map(statuses.map((status) => [status.id, status]));
    const statusCounts = new Map<RequestStatusCode, number>();

    for (const group of statusGroups) {
      const statusCode = statusById.get(group.currentStatusId)
        ?.code as RequestStatusCode | undefined;

      if (statusCode) {
        statusCounts.set(statusCode, this.groupCount(group));
      }
    }

    const priorityCounts = new Map<bigint, number>();

    for (const group of priorityGroups) {
      const priorityId = group.priorityId ?? group.reportedPriorityId;

      if (priorityId) {
        priorityCounts.set(
          priorityId,
          (priorityCounts.get(priorityId) ?? 0) + this.groupCount(group)
        );
      }
    }

    return {
      countsByStatus: REQUEST_STATUS_CODES.map((code) => {
        const status = statuses.find((item) => item.code === code);

        return {
          code,
          label: status?.name ?? this.statusLabel(code),
          count: statusCounts.get(code) ?? 0
        };
      }),
      countsByPriority: priorities.map((priority) => ({
        code: priority.code,
        label: priority.name,
        count: priorityCounts.get(priority.id) ?? 0
      })),
      overdueCount,
      slaAlerts: slaAlerts.map((alert) => this.toSlaAlert(alert, now)),
      drilldown: {
        base: '/manager/requests',
        overdue: '/manager/requests?overdue=true',
        byStatus: Object.fromEntries(
          REQUEST_STATUS_CODES.map((code) => [
            code,
            `/manager/requests?status=${encodeURIComponent(code)}`
          ])
        ),
        byPriority: Object.fromEntries(
          priorities.map((priority) => [
            priority.code,
            `/manager/requests?priorityId=${priority.id.toString()}`
          ])
        )
      },
      filters: {
        from: query.from,
        to: query.to,
        locationId: query.locationId ? String(query.locationId) : undefined
      }
    };
  }

  private buildBaseWhere(
    query: DashboardQueryDto
  ): Prisma.MaintenanceRequestWhereInput {
    const where: Prisma.MaintenanceRequestWhereInput = {};

    if (query.locationId) {
      where.locationId = BigInt(query.locationId);
    }

    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {})
      };
    }

    return where;
  }

  private toSlaAlert(alert: AlertRecord, now: Date) {
    const priority = alert.priority ?? alert.reportedPriority ?? undefined;

    return {
      id: alert.id.toString(),
      ticketNo: alert.ticketNo,
      title: alert.title,
      priority: priority
        ? {
            id: priority.id.toString(),
            code: priority.code,
            name: priority.name
          }
        : undefined,
      status: alert.currentStatus.code as RequestStatusCode,
      dueAt: alert.dueAt?.toISOString(),
      isOverdue: isOverdue({
        dueAt: alert.dueAt,
        statusCode: alert.currentStatus.code,
        now
      })
    };
  }

  private groupCount(group: { _count?: true | { id?: number } }) {
    return typeof group._count === 'object' ? group._count.id ?? 0 : 0;
  }

  private statusLabel(code: RequestStatusCode) {
    return code.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}
