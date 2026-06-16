import { Injectable } from '@nestjs/common';
import { Prisma, type RequestCategory, type PriorityLevel } from '@prisma/client';

import {
  CLOSEOUT_REOPENABLE_STATUS_CODES,
  REQUEST_STATUS
} from '../../common/constants/request-statuses.constant';
import { isOverdue } from '../../common/lib/overdue';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { ReportsQueryDto } from './dto/reports-query.dto';
import type { ManagerReportsDto } from './dto/reports-response.dto';

const REPORT_REQUEST_INCLUDE = Prisma.validator<Prisma.MaintenanceRequestInclude>()({
  category: true,
  reportedCategory: true,
  priority: true,
  reportedPriority: true,
  currentStatus: true,
  workStatusHistory: {
    include: {
      toStatus: true
    },
    orderBy: { changedAt: 'asc' }
  },
  assignments: {
    include: {
      technician: {
        select: { id: true, fullName: true }
      }
    }
  }
});

type ReportRequestRecord = Prisma.MaintenanceRequestGetPayload<{
  include: typeof REPORT_REQUEST_INCLUDE;
}>;

const REPORT_TECHNICIAN_ASSIGNMENT_INCLUDE =
  Prisma.validator<Prisma.RequestAssignmentInclude>()({
    request: {
      include: {
        workStatusHistory: {
          include: {
            toStatus: true
          },
          orderBy: { changedAt: 'asc' }
        }
      }
    }
  });

type ReportTechnicianAssignmentRecord = Prisma.RequestAssignmentGetPayload<{
  include: typeof REPORT_TECHNICIAN_ASSIGNMENT_INCLUDE;
}>;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getReports(query: ReportsQueryDto): Promise<ManagerReportsDto> {
    const generatedAt = new Date();
    const window = this.resolveWindow(query, generatedAt);
    const where: Prisma.MaintenanceRequestWhereInput = {
      createdAt: {
        gte: window.from,
        lte: window.to
      },
      ...(query.locationId ? { locationId: BigInt(query.locationId) } : {})
    };

    const [requests, categories, priorities, technicians] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: REPORT_REQUEST_INCLUDE
      }),
      this.prisma.requestCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' }
      }),
      this.prisma.priorityLevel.findMany({
        where: { isActive: true },
        orderBy: { weight: 'asc' }
      }),
      this.prisma.user.findMany({
        where: { role: { code: 'TECHNICIAN' } },
        select: {
          id: true,
          fullName: true,
          assignedRequests: {
            include: REPORT_TECHNICIAN_ASSIGNMENT_INCLUDE
          }
        }
      })
    ]);

    return {
      generatedAt: generatedAt.toISOString(),
      timeWindow: {
        from: window.from.toISOString(),
        to: window.to.toISOString()
      },
      byCategory: this.categoryBreakdown(requests, categories),
      byPriority: this.priorityBreakdown(requests, priorities, generatedAt),
      workload: technicians.map((technician) => {
        const assignedRequests = this.uniqueRequestAssignments(
          technician.assignedRequests
        );
        const activeCount = technician.assignedRequests.filter(
          (assignment) => assignment.isActive
        ).length;
        const completed = assignedRequests
          .map((assignment) => ({
            assignment,
            resolvedAt: this.firstResolvedAt(assignment.request)
          }))
          .filter(
          (item): item is {
              assignment: ReportTechnicianAssignmentRecord;
              resolvedAt: Date;
            } =>
              item.resolvedAt !== null &&
              item.resolvedAt >= window.from &&
              item.resolvedAt <= window.to
          );
        const onTimeCandidates = completed.filter(
          (item) => item.assignment.request.dueAt
        );
        const onTimeCount = onTimeCandidates.filter(
          (item) =>
            item.assignment.request.dueAt &&
            item.resolvedAt.getTime() <=
              item.assignment.request.dueAt.getTime()
        ).length;

        return {
          technicianId: technician.id.toString(),
          fullName: technician.fullName,
          activeCount,
          completedInWindow: completed.length,
          onTimeRate:
            onTimeCandidates.length > 0
              ? onTimeCount / onTimeCandidates.length
              : null
        };
      }),
      sla: this.slaSummary(requests, generatedAt)
    };
  }

  private resolveWindow(query: ReportsQueryDto, now: Date) {
    return {
      from: query.from
        ? new Date(query.from)
        : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      to: query.to ? new Date(query.to) : now
    };
  }

  private categoryBreakdown(
    requests: ReportRequestRecord[],
    categories: RequestCategory[]
  ) {
    return categories.map((category) => {
      const matching = requests.filter(
        (request) =>
          (request.category ?? request.reportedCategory)?.id === category.id
      );
      const resolutionHours = matching
        .map((request) => this.resolutionHours(request))
        .filter((value): value is number => value !== null);

      return {
        code: category.code,
        label: category.name,
        count: matching.length,
        avgResolutionHours: this.average(resolutionHours)
      };
    });
  }

  private priorityBreakdown(
    requests: ReportRequestRecord[],
    priorities: PriorityLevel[],
    now: Date
  ) {
    return priorities.map((priority) => {
      const matching = requests.filter(
        (request) => (request.priority ?? request.reportedPriority)?.id === priority.id
      );
      const overdueCount = matching.filter((request) =>
        isOverdue({
          dueAt: request.dueAt,
          statusCode: request.currentStatus.code,
          now
        })
      ).length;

      return {
        code: priority.code,
        label: priority.name,
        count: matching.length,
        overdueRate: matching.length > 0 ? overdueCount / matching.length : 0
      };
    });
  }

  private slaSummary(requests: ReportRequestRecord[], now: Date) {
    const closedOrResolved = requests
      .map((request) => ({
        request,
        reachedAt: this.firstResolvedOrClosedAt(request)
      }))
      .filter(
        (item): item is { request: ReportRequestRecord; reachedAt: Date } =>
          Boolean(item.reachedAt)
      );
    const onTimeCandidates = closedOrResolved.filter((item) => item.request.dueAt);
    const onTimeCount = onTimeCandidates.filter(
      (item) =>
        item.request.dueAt &&
        item.reachedAt.getTime() <= item.request.dueAt.getTime()
    ).length;
    const overdueActiveCount = requests.filter((request) =>
      isOverdue({
        dueAt: request.dueAt,
        statusCode: request.currentStatus.code,
        now
      })
    ).length;

    return {
      totalOpened: requests.length,
      totalClosedOrResolved: closedOrResolved.length,
      onTimeCount,
      onTimeRate:
        onTimeCandidates.length > 0 ? onTimeCount / onTimeCandidates.length : null,
      overdueActiveCount
    };
  }

  private firstResolvedAt(
    request: Pick<ReportRequestRecord, 'workStatusHistory'>
  ) {
    return (
      request.workStatusHistory.find(
        (history) => history.toStatus.code === REQUEST_STATUS.Resolved
      )?.changedAt ?? null
    );
  }

  private firstResolvedOrClosedAt(request: ReportRequestRecord) {
    return (
      request.workStatusHistory.find((history) =>
        CLOSEOUT_REOPENABLE_STATUS_CODES.includes(
          history.toStatus.code as never
        )
      )?.changedAt ?? null
    );
  }

  private resolutionHours(request: ReportRequestRecord) {
    const resolvedAt = this.firstResolvedAt(request);

    if (!resolvedAt) {
      return null;
    }

    return (
      (resolvedAt.getTime() - request.createdAt.getTime()) / (60 * 60 * 1000)
    );
  }

  private uniqueRequestAssignments(assignments: ReportTechnicianAssignmentRecord[]) {
    const seen = new Set<string>();

    return assignments.filter((assignment) => {
      const requestId = assignment.request.id.toString();

      if (seen.has(requestId)) {
        return false;
      }

      seen.add(requestId);

      return true;
    });
  }

  private average(values: number[]) {
    if (values.length === 0) {
      return null;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }
}
