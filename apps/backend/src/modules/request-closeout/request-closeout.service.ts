import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException
} from '@nestjs/common';
import { Prisma, type MaintenanceRequest } from '@prisma/client';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import { REQUEST_STATUS } from '../../common/constants/request-statuses.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import type { CloseRequestDto } from './dto/close-request.dto';
import type { ReopenRequestDto } from './dto/reopen-request.dto';

type CloseNotificationPayload = Pick<
  MaintenanceRequest,
  'id' | 'requesterId' | 'ticketNo' | 'title'
> & {
  exTechnicianId?: bigint;
  note: string;
};

type ReopenNotificationPayload = Pick<
  MaintenanceRequest,
  'id' | 'requesterId' | 'ticketNo' | 'title'
> & {
  fromStatus: string;
  toStatus: string;
  activeTechnicianId?: bigint;
  reason: string;
};

@Injectable()
export class RequestCloseoutService {
  private readonly logger = new Logger(RequestCloseoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly requestsService: RequestsService
  ) {}

  async close(
    requestId: number,
    dto: CloseRequestDto,
    manager: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.closeInTransaction(tx, requestId, dto, manager)
    );

    await this.notifyClosed(notificationPayload).catch((error) =>
      this.logger.warn(`Close notification skipped: ${this.message(error)}`)
    );

    return this.requestsService.getDetailForManager(requestId);
  }

  async reopen(
    requestId: number,
    dto: ReopenRequestDto,
    manager: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.reopenInTransaction(tx, requestId, dto, manager)
    );

    await this.notifyReopened(notificationPayload).catch((error) =>
      this.logger.warn(`Reopen notification skipped: ${this.message(error)}`)
    );

    return this.requestsService.getDetailForManager(requestId);
  }

  private async closeInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: CloseRequestDto,
    manager: AuthenticatedUser
  ): Promise<CloseNotificationPayload> {
    const request = await tx.maintenanceRequest.findUnique({
      where: { id: BigInt(requestId) },
      include: {
        currentStatus: true,
        assignments: {
          where: { isActive: true },
          take: 1
        }
      }
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.currentStatus.code !== REQUEST_STATUS.Resolved) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_CLOSABLE,
        message: 'Request must be Resolved to close',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    const closed = await tx.requestStatus.findUnique({
      where: { code: REQUEST_STATUS.Closed }
    });

    if (!closed) {
      throw new InternalServerErrorException('Missing Closed status');
    }

    const updated = await tx.maintenanceRequest.updateMany({
      where: {
        id: request.id,
        currentStatusId: request.currentStatusId
      },
      data: { currentStatusId: closed.id }
    });

    if (updated.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_CLOSABLE,
        message: 'Request status changed before close completed',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    const activeAssignment = request.assignments[0];
    const note = dto.closingNote?.trim() || 'Request closed by manager';

    if (activeAssignment) {
      const deactivated = await tx.requestAssignment.updateMany({
        where: {
          id: activeAssignment.id,
          isActive: true
        },
        data: {
          isActive: false,
          unassignedAt: new Date(),
          unassignedByUserId: BigInt(manager.userId),
          unassignmentReason: note
        }
      });

      if (deactivated.count !== 1) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.REQUEST_NOT_CLOSABLE,
          message: 'Active assignment changed before close completed',
          details: { requestId: request.id.toString() }
        });
      }
    }

    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatusId: request.currentStatusId,
        toStatusId: closed.id,
        changedByUserId: BigInt(manager.userId),
        note
      }
    });

    return {
      id: request.id,
      requesterId: request.requesterId,
      ticketNo: request.ticketNo,
      title: request.title,
      exTechnicianId: activeAssignment?.technicianId,
      note
    };
  }

  private async reopenInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: ReopenRequestDto,
    manager: AuthenticatedUser
  ): Promise<ReopenNotificationPayload> {
    const request = await tx.maintenanceRequest.findUnique({
      where: { id: BigInt(requestId) },
      include: {
        currentStatus: true,
        assignments: {
          where: { isActive: true },
          take: 1
        }
      }
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    const fromStatus = request.currentStatus.code;
    const targetStatusCode =
      fromStatus === REQUEST_STATUS.Resolved
        ? REQUEST_STATUS.InProgress
        : fromStatus === REQUEST_STATUS.Closed
          ? REQUEST_STATUS.InReview
          : null;

    if (!targetStatusCode) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_REOPENABLE,
        message: 'Request must be Resolved or Closed to reopen',
        details: { currentStatus: fromStatus }
      });
    }

    const targetStatus = await tx.requestStatus.findUnique({
      where: { code: targetStatusCode }
    });

    if (!targetStatus) {
      throw new InternalServerErrorException(`Missing ${targetStatusCode} status`);
    }

    const updated = await tx.maintenanceRequest.updateMany({
      where: {
        id: request.id,
        currentStatusId: request.currentStatusId
      },
      data: { currentStatusId: targetStatus.id }
    });

    if (updated.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_REOPENABLE,
        message: 'Request status changed before reopen completed',
        details: { currentStatus: fromStatus }
      });
    }

    const reason = dto.reason.trim();

    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatusId: request.currentStatusId,
        toStatusId: targetStatus.id,
        changedByUserId: BigInt(manager.userId),
        note: reason
      }
    });

    return {
      id: request.id,
      requesterId: request.requesterId,
      ticketNo: request.ticketNo,
      title: request.title,
      fromStatus,
      toStatus: targetStatusCode,
      activeTechnicianId: request.assignments[0]?.technicianId,
      reason
    };
  }

  private async notifyClosed(payload: CloseNotificationPayload) {
    const message = `${payload.title} was closed. Note: ${this.truncate(
      payload.note
    )}`;
    const notifications = [
      this.notifications.create({
        recipientUserId: payload.requesterId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.REQUEST_CLOSED,
        title: `Request ${payload.ticketNo} closed`,
        message
      })
    ];

    if (payload.exTechnicianId) {
      notifications.push(
        this.notifications.create({
          recipientUserId: payload.exTechnicianId,
          requestId: payload.id,
          type: NOTIFICATION_TYPES.REQUEST_CLOSED,
          title: `Request ${payload.ticketNo} closed`,
          message
        })
      );
    }

    await Promise.all(notifications);
  }

  private async notifyReopened(payload: ReopenNotificationPayload) {
    const message = `${payload.title} reopened from ${
      payload.fromStatus
    } to ${payload.toStatus}. Reason: ${this.truncate(payload.reason)}`;
    const notifications = [
      this.notifications.create({
        recipientUserId: payload.requesterId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.REQUEST_REOPENED,
        title: `Request ${payload.ticketNo} reopened`,
        message
      })
    ];

    if (payload.activeTechnicianId) {
      notifications.push(
        this.notifications.create({
          recipientUserId: payload.activeTechnicianId,
          requestId: payload.id,
          type: NOTIFICATION_TYPES.REQUEST_REOPENED,
          title: `Task ${payload.ticketNo} reopened`,
          message
        })
      );
    }

    await Promise.all(notifications);
  }

  private truncate(value: string) {
    return value.length > 180 ? `${value.slice(0, 177)}...` : value;
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
