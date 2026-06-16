import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnprocessableEntityException
} from '@nestjs/common';
import { Prisma, type MaintenanceRequest } from '@prisma/client';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import {
  ACTIVE_ASSIGNMENT_STATUS_CODES,
  REQUEST_STATUS,
  type RequestStatusCode
} from '../../common/constants/request-statuses.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import type { AddWorkLogDto, WorkStatusTransition } from './dto/add-work-log.dto';
import type { ResolveTaskDto } from './dto/resolve-task.dto';

interface TransitionRule {
  from: RequestStatusCode;
  to: RequestStatusCode;
}

type TechnicianRequestRecord = MaintenanceRequest & {
  currentStatus: { id: bigint; code: string };
  assignments: Array<{ id: bigint; technicianId: bigint }>;
};

type WorkStatusNotificationPayload = Pick<
  MaintenanceRequest,
  'id' | 'ticketNo' | 'title'
> & {
  toStatus?: RequestStatusCode;
};

type ResolveNotificationPayload = Pick<
  MaintenanceRequest,
  'id' | 'requesterId' | 'ticketNo' | 'title'
>;

const TRANSITION_RULES: Record<WorkStatusTransition, TransitionRule> = {
  START_WORK: {
    from: REQUEST_STATUS.Assigned,
    to: REQUEST_STATUS.InProgress
  },
  PUT_ON_HOLD: {
    from: REQUEST_STATUS.InProgress,
    to: REQUEST_STATUS.OnHold
  },
  RESUME_WORK: {
    from: REQUEST_STATUS.OnHold,
    to: REQUEST_STATUS.InProgress
  }
};

const LOG_ALLOWED_STATUSES = ACTIVE_ASSIGNMENT_STATUS_CODES;

@Injectable()
export class WorkLogsService {
  private readonly logger = new Logger(WorkLogsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly requestsService: RequestsService
  ) {}

  async addLog(
    requestId: number,
    dto: AddWorkLogDto,
    technician: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.addLogInTransaction(tx, requestId, dto, technician)
    );

    if (notificationPayload.toStatus) {
      await this.notifyManagers(notificationPayload).catch((error) =>
        this.logger.warn(`Work status notification skipped: ${this.message(error)}`)
      );
    }

    return this.requestsService.getDetailForTechnician(requestId, technician);
  }

  async resolve(
    requestId: number,
    dto: ResolveTaskDto,
    technician: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.resolveInTransaction(tx, requestId, dto, technician)
    );

    await this.notifyResolved(notificationPayload).catch((error) =>
      this.logger.warn(`Resolve notification skipped: ${this.message(error)}`)
    );

    return this.requestsService.getDetailForTechnician(requestId, technician);
  }

  private async addLogInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: AddWorkLogDto,
    technician: AuthenticatedUser
  ): Promise<WorkStatusNotificationPayload> {
    const request = await this.findTechnicianRequest(tx, requestId, technician);
    const activeAssignment = request.assignments[0];
    const currentStatus = request.currentStatus.code as RequestStatusCode;
    let nextStatus: RequestStatusCode | undefined;

    if (!activeAssignment) {
      throw new ForbiddenException('Task is not assigned to current technician');
    }

    if (dto.statusTransition) {
      const rule = TRANSITION_RULES[dto.statusTransition];

      if (currentStatus !== rule.from) {
        throw this.invalidTransition(currentStatus);
      }

      const targetStatus = await tx.requestStatus.findUnique({
        where: { code: rule.to }
      });

      if (!targetStatus) {
        throw new InternalServerErrorException(`Missing ${rule.to} status`);
      }

      const updated = await tx.maintenanceRequest.updateMany({
        where: {
          id: request.id,
          currentStatusId: request.currentStatusId
        },
        data: { currentStatusId: targetStatus.id }
      });

      if (updated.count !== 1) {
        throw this.invalidTransition(currentStatus);
      }

      await tx.statusHistory.create({
        data: {
          requestId: request.id,
          fromStatusId: request.currentStatusId,
          toStatusId: targetStatus.id,
          changedByUserId: BigInt(technician.userId),
          note: dto.logNote
        }
      });

      nextStatus = rule.to;
    } else if (!LOG_ALLOWED_STATUSES.includes(currentStatus as never)) {
      throw this.invalidTransition(currentStatus);
    }

    await tx.workLog.create({
      data: {
        assignmentId: activeAssignment.id,
        loggedByUserId: BigInt(technician.userId),
        logNote: dto.logNote,
        timeSpentMinutes: dto.timeSpentMinutes ?? 0
      }
    });

    return {
      id: request.id,
      ticketNo: request.ticketNo,
      title: request.title,
      toStatus: nextStatus
    };
  }

  private async resolveInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: ResolveTaskDto,
    technician: AuthenticatedUser
  ): Promise<ResolveNotificationPayload> {
    const request = await this.findTechnicianRequest(tx, requestId, technician);
    const activeAssignment = request.assignments[0];

    if (!activeAssignment) {
      throw new ForbiddenException('Task is not assigned to current technician');
    }

    if (request.currentStatus.code !== REQUEST_STATUS.InProgress) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_RESOLVABLE,
        message: 'Request must be InProgress to resolve',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    const evidenceCount = await tx.requestAttachment.count({
      where: {
        requestId: request.id,
        attachmentType: { startsWith: 'TECHNICIAN_EVIDENCE' }
      }
    });

    if (evidenceCount === 0) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.RESOLVE_REQUIRES_EVIDENCE,
        message: 'Upload evidence before resolving this task',
        details: {
          hint: 'Upload at least one technician evidence before resolving.'
        }
      });
    }

    const resolvedStatus = await tx.requestStatus.findUnique({
      where: { code: REQUEST_STATUS.Resolved }
    });

    if (!resolvedStatus) {
      throw new InternalServerErrorException('Missing Resolved status');
    }

    const updated = await tx.maintenanceRequest.updateMany({
      where: {
        id: request.id,
        currentStatusId: request.currentStatusId
      },
      data: { currentStatusId: resolvedStatus.id }
    });

    if (updated.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_RESOLVABLE,
        message: 'Request status changed before resolve completed',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatusId: request.currentStatusId,
        toStatusId: resolvedStatus.id,
        changedByUserId: BigInt(technician.userId),
        note: dto.completionNote
      }
    });

    await tx.workLog.create({
      data: {
        assignmentId: activeAssignment.id,
        loggedByUserId: BigInt(technician.userId),
        logNote: `Marked as Resolved: ${dto.completionNote}`,
        timeSpentMinutes: 0
      }
    });

    return {
      id: request.id,
      requesterId: request.requesterId,
      ticketNo: request.ticketNo,
      title: request.title
    };
  }

  private async findTechnicianRequest(
    tx: Prisma.TransactionClient,
    requestId: number,
    technician: AuthenticatedUser
  ): Promise<TechnicianRequestRecord> {
    const request = await tx.maintenanceRequest.findFirst({
      where: {
        id: BigInt(requestId),
        assignments: {
          some: {
            technicianId: BigInt(technician.userId),
            isActive: true
          }
        }
      },
      include: {
        currentStatus: true,
        assignments: {
          where: {
            technicianId: BigInt(technician.userId),
            isActive: true
          },
          take: 1
        }
      }
    });

    if (!request) {
      throw new ForbiddenException('Task is not assigned to current technician');
    }

    return request;
  }

  private invalidTransition(currentStatus: string) {
    return new UnprocessableEntityException({
      code: ERROR_CODES.INVALID_STATUS_TRANSITION,
      message: 'Work status transition is not allowed',
      details: { currentStatus }
    });
  }

  private async notifyManagers(payload: WorkStatusNotificationPayload) {
    const managers = await this.prisma.user.findMany({
      where: {
        accountStatus: 'Active',
        role: { code: 'MANAGER' }
      }
    });

    await Promise.all(
      managers.map((manager) =>
        this.notifications.create({
          recipientUserId: manager.id,
          requestId: payload.id,
          type: NOTIFICATION_TYPES.WORK_STATUS_CHANGED,
          title: `Work status changed ${payload.ticketNo}`,
          message: `${payload.title} moved to ${payload.toStatus}.`
        })
      )
    );
  }

  private async notifyResolved(payload: ResolveNotificationPayload) {
    const managers = await this.prisma.user.findMany({
      where: {
        accountStatus: 'Active',
        role: { code: 'MANAGER' }
      }
    });

    await Promise.all([
      ...managers.map((manager) =>
        this.notifications.create({
          recipientUserId: manager.id,
          requestId: payload.id,
          type: NOTIFICATION_TYPES.REQUEST_RESOLVED,
          title: `Request resolved ${payload.ticketNo}`,
          message: `${payload.title} was marked resolved by the technician.`
        })
      ),
      this.notifications.create({
        recipientUserId: payload.requesterId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.REQUEST_RESOLVED,
        title: `Request ${payload.ticketNo} resolved`,
        message: `${payload.title} was marked resolved by the technician.`
      })
    ]);
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
