import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException
} from '@nestjs/common';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import {
  REJECTABLE_STATUS_CODES,
  REQUEST_STATUS
} from '../../common/constants/request-statuses.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import { RejectRequestDto } from './dto/reject-request.dto';
import { TriageRequestDto } from './dto/triage-request.dto';

@Injectable()
export class TriageService {
  private readonly logger = new Logger(TriageService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly requestsService: RequestsService
  ) {}

  async triage(
    requestId: number,
    dto: TriageRequestDto,
    manager: AuthenticatedUser
  ) {
    const dueAt = new Date(dto.dueAt);

    if (Number.isNaN(dueAt.getTime()) || dueAt.getTime() <= Date.now()) {
      throw new BadRequestException({
        message: 'Due date must be in the future',
        details: [
          {
            field: 'dueAt',
            messages: ['Due date must be in the future']
          }
        ]
      });
    }

    const notificationPayload = await this.prisma.$transaction(async (tx) => {
      const request = await tx.maintenanceRequest.findUnique({
        where: { id: BigInt(requestId) },
        include: { currentStatus: true }
      });

      if (!request) {
        throw new NotFoundException('Request not found');
      }

      if (request.currentStatus.code !== REQUEST_STATUS.Submitted) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.REQUEST_NOT_TRIAGABLE,
          message: 'Request must be in Submitted state to triage',
          details: { currentStatus: request.currentStatus.code }
        });
      }

      const [category, priority, inReview] = await Promise.all([
        tx.requestCategory.findFirst({
          where: { id: BigInt(dto.categoryId), isActive: true }
        }),
        tx.priorityLevel.findFirst({
          where: { id: BigInt(dto.priorityId), isActive: true }
        }),
        tx.requestStatus.findUnique({ where: { code: REQUEST_STATUS.InReview } })
      ]);

      if (!category) {
        throw this.fieldBadRequest(
          'categoryId',
          'Category is not available'
        );
      }

      if (!priority) {
        throw this.fieldBadRequest(
          'priorityId',
          'Priority is not available'
        );
      }

      if (!inReview) {
        throw new InternalServerErrorException('Missing InReview status');
      }

      const updated = await tx.maintenanceRequest.updateMany({
        where: {
          id: request.id,
          currentStatusId: request.currentStatusId
        },
        data: {
          categoryId: category.id,
          priorityId: priority.id,
          dueAt,
          currentStatusId: inReview.id
        }
      });

      if (updated.count !== 1) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.REQUEST_NOT_TRIAGABLE,
          message: 'Request must be in Submitted state to triage',
          details: { currentStatus: request.currentStatus.code }
        });
      }

      await tx.statusHistory.create({
        data: {
          requestId: request.id,
          fromStatusId: request.currentStatusId,
          toStatusId: inReview.id,
          changedByUserId: BigInt(manager.userId),
          note: dto.note?.trim() || 'Request triaged'
        }
      });

      return {
        requestId: request.id,
        requesterId: request.requesterId,
        ticketNo: request.ticketNo,
        title: request.title
      };
    });

    await this.notifications
      .create({
        recipientUserId: notificationPayload.requesterId,
        requestId: notificationPayload.requestId,
        type: NOTIFICATION_TYPES.REQUEST_TRIAGED,
        title: `Request ${notificationPayload.ticketNo} triaged`,
        message: `${notificationPayload.title} was triaged and moved to In Review.`
      })
      .catch((error) =>
        this.logger.warn(`Triage notification skipped: ${this.message(error)}`)
      );

    return this.requestsService.getDetailForManager(requestId, manager);
  }

  async reject(
    requestId: number,
    dto: RejectRequestDto,
    manager: AuthenticatedUser
  ) {
    const reason = dto.reason.trim();
    const notificationPayload = await this.prisma.$transaction(async (tx) => {
      const request = await tx.maintenanceRequest.findUnique({
        where: { id: BigInt(requestId) },
        include: { currentStatus: true }
      });

      if (!request) {
        throw new NotFoundException('Request not found');
      }

      if (
        !REJECTABLE_STATUS_CODES.includes(request.currentStatus.code as never)
      ) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.REQUEST_NOT_REJECTABLE,
          message: 'Request must be Submitted or InReview to reject',
          details: { currentStatus: request.currentStatus.code }
        });
      }

      const rejected = await tx.requestStatus.findUnique({
        where: { code: REQUEST_STATUS.Rejected }
      });

      if (!rejected) {
        throw new InternalServerErrorException('Missing Rejected status');
      }

      const updated = await tx.maintenanceRequest.updateMany({
        where: {
          id: request.id,
          currentStatusId: request.currentStatusId
        },
        data: {
          currentStatusId: rejected.id
        }
      });

      if (updated.count !== 1) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.REQUEST_NOT_REJECTABLE,
          message: 'Request must be Submitted or InReview to reject',
          details: { currentStatus: request.currentStatus.code }
        });
      }

      await tx.statusHistory.create({
        data: {
          requestId: request.id,
          fromStatusId: request.currentStatusId,
          toStatusId: rejected.id,
          changedByUserId: BigInt(manager.userId),
          note: reason
        }
      });

      return {
        requestId: request.id,
        requesterId: request.requesterId,
        ticketNo: request.ticketNo,
        title: request.title
      };
    });

    await this.notifications
      .create({
        recipientUserId: notificationPayload.requesterId,
        requestId: notificationPayload.requestId,
        type: NOTIFICATION_TYPES.REQUEST_REJECTED,
        title: `Request ${notificationPayload.ticketNo} rejected`,
        message: `${notificationPayload.title} was rejected. Reason: ${reason}`
      })
      .catch((error) =>
        this.logger.warn(`Reject notification skipped: ${this.message(error)}`)
      );

    return this.requestsService.getDetailForManager(requestId, manager);
  }

  private fieldBadRequest(field: string, message: string) {
    return new BadRequestException({
      message,
      details: [{ field, messages: [message] }]
    });
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
