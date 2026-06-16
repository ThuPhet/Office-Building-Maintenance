import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type PriorityLevel } from '@prisma/client';

import {
  REQUEST_STATUS,
  type RequestStatusCode
} from '../../common/constants/request-statuses.constant';
import { isOverdue } from '../../common/lib/overdue';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { SettingsService } from '../settings/settings.service';
import type {
  TechnicianSort,
  TechnicianWorkloadBand,
  TechniciansQueryDto
} from './dto/technicians-query.dto';
import type {
  TechnicianAssignmentDto,
  TechnicianProfileDto,
  TechnicianRecentCompletedDto,
  TechniciansResponseDto
} from './dto/technician-response.dto';

const TECHNICIAN_PROFILE_ASSIGNMENT_INCLUDE =
  Prisma.validator<Prisma.RequestAssignmentInclude>()({
    request: {
      include: {
        currentStatus: true,
        priority: true,
        reportedPriority: true,
        workStatusHistory: {
          include: {
            toStatus: true
          },
          orderBy: { changedAt: 'asc' }
        }
      }
    }
  });

type TechnicianProfileAssignmentRecord = Prisma.RequestAssignmentGetPayload<{
  include: typeof TECHNICIAN_PROFILE_ASSIGNMENT_INCLUDE;
}>;

@Injectable()
export class TechnicianService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService
  ) {}

  async list(query: TechniciansQueryDto): Promise<TechniciansResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const where: Prisma.UserWhereInput = {
      role: { code: 'TECHNICIAN' }
    };

    if (query.status) {
      where.accountStatus = query.status;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { username: { contains: search } },
        { fullName: { contains: search } },
        { email: { contains: search } }
      ];
    }

    const [technicians, workloadLimit] = await Promise.all([
      this.prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        accountStatus: true,
        assignedRequests: {
          select: {
            assignedAt: true,
            isActive: true
          },
          orderBy: { assignedAt: 'desc' }
        }
      }
      }),
      this.settings.getTechnicianWorkloadLimit()
    ]);

    const mapped = technicians
      .map((technician) => {
        const activeAssignmentCount = technician.assignedRequests.filter(
          (assignment) => assignment.isActive
        ).length;
        const workloadBand = this.workloadBand(
          activeAssignmentCount,
          workloadLimit
        );

        return {
          id: technician.id.toString(),
          username: technician.username,
          fullName: technician.fullName,
          email: technician.email,
          accountStatus: technician.accountStatus,
          activeAssignmentCount,
          totalAssignmentCount: technician.assignedRequests.length,
          lastAssignedAt: technician.assignedRequests[0]?.assignedAt.toISOString(),
          workloadBand
        };
      })
      .filter((technician) =>
        query.workload ? technician.workloadBand === query.workload : true
      )
      .sort((left, right) => this.compareTechnicians(left, right, query.sort));

    const total = mapped.length;
    const items = mapped.slice((page - 1) * pageSize, page * pageSize);

    return {
      items,
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async profile(id: number): Promise<TechnicianProfileDto> {
    return this.profileByTechnicianId(BigInt(id));
  }

  async profileForCurrentUser(
    user: AuthenticatedUser
  ): Promise<TechnicianProfileDto> {
    return this.profileByTechnicianId(BigInt(user.userId));
  }

  private async profileByTechnicianId(
    technicianId: bigint
  ): Promise<TechnicianProfileDto> {
    const [technician, workloadLimit] = await Promise.all([
      this.prisma.user.findFirst({
      where: {
        id: technicianId,
        role: { code: 'TECHNICIAN' }
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        accountStatus: true,
        createdAt: true,
        assignedRequests: {
          include: TECHNICIAN_PROFILE_ASSIGNMENT_INCLUDE,
          orderBy: { assignedAt: 'desc' }
        }
      }
      }),
      this.settings.getTechnicianWorkloadLimit()
    ]);

    if (!technician) {
      throw new NotFoundException('Technician not found');
    }

    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const uniqueAssignments = this.uniqueRequestAssignments(
      technician.assignedRequests
    );
    const activeAssignments = technician.assignedRequests
      .filter((assignment) => assignment.isActive)
      .sort((left, right) => this.compareDueAt(left, right));
    const activeAssignmentDtos = activeAssignments.map((assignment) =>
      this.toActiveAssignment(assignment, now)
    );
    const resolved = uniqueAssignments
      .map((assignment) => ({
        assignment,
        resolvedAt: this.firstResolvedAt(assignment)
      }))
      .filter(
        (item): item is {
          assignment: TechnicianProfileAssignmentRecord;
          resolvedAt: Date;
        } => Boolean(item.resolvedAt)
      );
    const completedLast30Days = resolved.filter(
      (item) => item.resolvedAt >= last30Days
    ).length;
    const averageResolutionHours = this.average(
      resolved.map(
        (item) =>
          (item.resolvedAt.getTime() - item.assignment.request.createdAt.getTime()) /
          (60 * 60 * 1000)
      )
    );
    const onTimeCandidates = resolved.filter(
      (item) => item.assignment.request.dueAt
    );
    const onTimeCount = onTimeCandidates.filter(
      (item) =>
        item.assignment.request.dueAt &&
        item.resolvedAt.getTime() <= item.assignment.request.dueAt.getTime()
    ).length;

    return {
      profile: {
        id: technician.id.toString(),
        username: technician.username,
        fullName: technician.fullName,
        email: technician.email,
        phone: technician.phone ?? undefined,
        avatarUrl: technician.avatarUrl ?? undefined,
        accountStatus: technician.accountStatus,
        createdAt: technician.createdAt.toISOString(),
        workloadBand: this.workloadBand(activeAssignments.length, workloadLimit)
      },
      stats: {
        activeAssignmentCount: activeAssignments.length,
        completedAssignmentCount: resolved.length,
        inProgressAssignmentCount: activeAssignmentDtos.filter(
          (assignment) => assignment.status === REQUEST_STATUS.InProgress
        ).length,
        overdueAssignmentCount: activeAssignmentDtos.filter(
          (assignment) => assignment.isOverdue
        ).length,
        completedLast30Days,
        averageResolutionHours,
        onTimeRate:
          onTimeCandidates.length > 0 ? onTimeCount / onTimeCandidates.length : null
      },
      activeAssignments: activeAssignmentDtos,
      recentCompleted: resolved
        .sort((left, right) => right.resolvedAt.getTime() - left.resolvedAt.getTime())
        .slice(0, 10)
        .map((item) => this.toRecentCompleted(item.assignment, item.resolvedAt))
    };
  }

  private workloadBand(
    activeCount: number,
    workloadLimit: number
  ): TechnicianWorkloadBand {
    if (activeCount === 0) {
      return 'idle';
    }

    const normalizedLimit = Math.max(1, workloadLimit);
    const balancedLimit = Math.max(1, Math.floor(normalizedLimit / 2));

    if (activeCount <= balancedLimit) {
      return 'balanced';
    }

    if (activeCount <= normalizedLimit) {
      return 'busy';
    }

    return 'overloaded';
  }

  private compareTechnicians(
    left: TechniciansResponseDto['items'][number],
    right: TechniciansResponseDto['items'][number],
    sort: TechnicianSort
  ) {
    if (sort === 'activeAssignmentCount') {
      return (
        right.activeAssignmentCount - left.activeAssignmentCount ||
        left.fullName.localeCompare(right.fullName)
      );
    }

    if (sort === 'lastAssignedAt') {
      return (
        Date.parse(right.lastAssignedAt ?? '') -
          Date.parse(left.lastAssignedAt ?? '') ||
        left.fullName.localeCompare(right.fullName)
      );
    }

    return left.fullName.localeCompare(right.fullName);
  }

  private compareDueAt(
    left: TechnicianProfileAssignmentRecord,
    right: TechnicianProfileAssignmentRecord
  ) {
    return (
      (left.request.dueAt?.getTime() ?? Number.MAX_SAFE_INTEGER) -
        (right.request.dueAt?.getTime() ?? Number.MAX_SAFE_INTEGER) ||
      left.request.createdAt.getTime() - right.request.createdAt.getTime()
    );
  }

  private uniqueRequestAssignments(
    assignments: TechnicianProfileAssignmentRecord[]
  ) {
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

  private firstResolvedAt(assignment: TechnicianProfileAssignmentRecord) {
    return (
      assignment.request.workStatusHistory.find(
        (history) => history.toStatus.code === REQUEST_STATUS.Resolved
      )?.changedAt ?? null
    );
  }

  private toActiveAssignment(
    assignment: TechnicianProfileAssignmentRecord,
    now: Date
  ): TechnicianAssignmentDto {
    const priority = this.effectivePriority(assignment);

    return {
      id: assignment.request.id.toString(),
      ticketNo: assignment.request.ticketNo,
      title: assignment.request.title,
      priority: priority ? this.toPriority(priority) : undefined,
      status: assignment.request.currentStatus.code as RequestStatusCode,
      dueAt: assignment.request.dueAt?.toISOString(),
      isOverdue: isOverdue({
        dueAt: assignment.request.dueAt,
        statusCode: assignment.request.currentStatus.code,
        now
      })
    };
  }

  private toRecentCompleted(
    assignment: TechnicianProfileAssignmentRecord,
    resolvedAt: Date
  ): TechnicianRecentCompletedDto {
    const priority = this.effectivePriority(assignment);

    return {
      id: assignment.request.id.toString(),
      ticketNo: assignment.request.ticketNo,
      title: assignment.request.title,
      resolvedAt: resolvedAt.toISOString(),
      priority: priority ? this.toPriority(priority) : undefined
    };
  }

  private effectivePriority(assignment: TechnicianProfileAssignmentRecord) {
    return assignment.request.priority ?? assignment.request.reportedPriority ?? null;
  }

  private toPriority(priority: PriorityLevel) {
    return {
      id: priority.id.toString(),
      code: priority.code,
      name: priority.name
    };
  }

  private average(values: number[]) {
    if (values.length === 0) {
      return null;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }
}
