import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException
} from '@nestjs/common';
import { Prisma, type MaintenanceRequest, type User } from '@prisma/client';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import {
  ACTIVE_ASSIGNMENT_STATUS_CODES,
  REQUEST_STATUS
} from '../../common/constants/request-statuses.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import { AssignRequestDto } from './dto/assign-request.dto';
import type { EligibleTechnicianDto } from './dto/eligible-technician.dto';
import { ReassignRequestDto } from './dto/reassign-request.dto';

type AssignmentNotificationPayload = Pick<
  MaintenanceRequest,
  'id' | 'requesterId' | 'ticketNo' | 'title'
> & {
  newTechnicianId: bigint;
  oldTechnicianId?: bigint;
};

@Injectable()
export class AssignmentsService {
  private readonly logger = new Logger(AssignmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly requestsService: RequestsService
  ) {}

  async listEligibleTechnicians(): Promise<EligibleTechnicianDto[]> {
    const technicians = await this.prisma.user.findMany({
      where: {
        accountStatus: 'Active',
        role: { code: 'TECHNICIAN' }
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        _count: {
          select: {
            assignedRequests: {
              where: { isActive: true }
            }
          }
        }
      }
    });

    return technicians
      .map((technician) => ({
        id: technician.id.toString(),
        username: technician.username,
        fullName: technician.fullName,
        activeAssignmentCount: technician._count.assignedRequests
      }))
      .sort(
        (left, right) =>
          left.activeAssignmentCount - right.activeAssignmentCount ||
          left.fullName.localeCompare(right.fullName)
      );
  }

  async assign(
    requestId: number,
    dto: AssignRequestDto,
    manager: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.assignInTransaction(tx, requestId, dto, manager)
    );

    await this.notifyAssigned(notificationPayload).catch((error) =>
      this.logger.warn(`Assign notification skipped: ${this.message(error)}`)
    );

    return this.requestsService.getDetailForManager(requestId);
  }

  async reassign(
    requestId: number,
    dto: ReassignRequestDto,
    manager: AuthenticatedUser
  ) {
    const notificationPayload = await this.prisma.$transaction((tx) =>
      this.reassignInTransaction(tx, requestId, dto, manager)
    );

    await this.notifyReassigned(notificationPayload).catch((error) =>
      this.logger.warn(`Reassign notification skipped: ${this.message(error)}`)
    );

    return this.requestsService.getDetailForManager(requestId);
  }

  private async assignInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: AssignRequestDto,
    manager: AuthenticatedUser
  ): Promise<AssignmentNotificationPayload> {
    const request = await tx.maintenanceRequest.findUnique({
      where: { id: BigInt(requestId) },
      include: { currentStatus: true }
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.currentStatus.code !== REQUEST_STATUS.InReview) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_ASSIGNABLE,
        message: 'Request must be in InReview state to assign',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    const technician = await this.assertEligibleTechnician(
      tx,
      BigInt(dto.technicianId)
    );
    const activeAssignmentCount = await tx.requestAssignment.count({
      where: { requestId: request.id, isActive: true }
    });

    if (activeAssignmentCount !== 0) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.ACTIVE_ASSIGNMENT_CONFLICT,
        message: 'Request already has an active assignment',
        details: { requestId: request.id.toString() }
      });
    }

    const assigned = await tx.requestStatus.findUnique({
      where: { code: REQUEST_STATUS.Assigned }
    });

    if (!assigned) {
      throw new InternalServerErrorException('Missing Assigned status');
    }

    const updated = await tx.maintenanceRequest.updateMany({
      where: {
        id: request.id,
        currentStatusId: request.currentStatusId
      },
      data: {
        currentStatusId: assigned.id
      }
    });

    if (updated.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_ASSIGNABLE,
        message: 'Request must be in InReview state to assign',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    await tx.requestAssignment.create({
      data: {
        requestId: request.id,
        technicianId: technician.id,
        assignedByUserId: BigInt(manager.userId),
        assignmentNote: dto.assignmentNote?.trim() || null,
        isActive: true
      }
    });

    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatusId: request.currentStatusId,
        toStatusId: assigned.id,
        changedByUserId: BigInt(manager.userId),
        note: dto.assignmentNote?.trim() || 'Request assigned'
      }
    });

    return {
      id: request.id,
      requesterId: request.requesterId,
      ticketNo: request.ticketNo,
      title: request.title,
      newTechnicianId: technician.id
    };
  }

  private async reassignInTransaction(
    tx: Prisma.TransactionClient,
    requestId: number,
    dto: ReassignRequestDto,
    manager: AuthenticatedUser
  ): Promise<AssignmentNotificationPayload> {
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

    if (
      !ACTIVE_ASSIGNMENT_STATUS_CODES.includes(
        request.currentStatus.code as never
      )
    ) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_REASSIGNABLE,
        message: 'Request must be Assigned, InProgress, or OnHold to reassign',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    const currentAssignment = request.assignments[0];

    if (!currentAssignment) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.ACTIVE_ASSIGNMENT_CONFLICT,
        message: 'Request does not have an active assignment',
        details: { requestId: request.id.toString() }
      });
    }

    const technician = await this.assertEligibleTechnician(
      tx,
      BigInt(dto.technicianId)
    );

    if (technician.id === currentAssignment.technicianId) {
      throw new BadRequestException({
        message: 'New technician must be different from current technician',
        details: [
          {
            field: 'technicianId',
            messages: ['New technician must be different from current technician']
          }
        ]
      });
    }

    const assigned = await tx.requestStatus.findUnique({
      where: { code: REQUEST_STATUS.Assigned }
    });

    if (!assigned) {
      throw new InternalServerErrorException('Missing Assigned status');
    }

    const closed = await tx.requestAssignment.updateMany({
      where: {
        id: currentAssignment.id,
        requestId: request.id,
        isActive: true
      },
      data: {
        isActive: false,
        unassignedAt: new Date(),
        unassignedByUserId: BigInt(manager.userId),
        unassignmentReason: dto.reason
      }
    });

    if (closed.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.ACTIVE_ASSIGNMENT_CONFLICT,
        message: 'Active assignment changed before reassign completed',
        details: { requestId: request.id.toString() }
      });
    }

    const updated = await tx.maintenanceRequest.updateMany({
      where: {
        id: request.id,
        currentStatusId: request.currentStatusId
      },
      data: {
        currentStatusId: assigned.id
      }
    });

    if (updated.count !== 1) {
      throw new UnprocessableEntityException({
        code: ERROR_CODES.REQUEST_NOT_REASSIGNABLE,
        message: 'Request status changed before reassign completed',
        details: { currentStatus: request.currentStatus.code }
      });
    }

    await tx.requestAssignment.create({
      data: {
        requestId: request.id,
        technicianId: technician.id,
        assignedByUserId: BigInt(manager.userId),
        assignmentNote: dto.reason,
        isActive: true
      }
    });

    await tx.statusHistory.create({
      data: {
        requestId: request.id,
        fromStatusId: request.currentStatusId,
        toStatusId: assigned.id,
        changedByUserId: BigInt(manager.userId),
        note: dto.reason
      }
    });

    return {
      id: request.id,
      requesterId: request.requesterId,
      ticketNo: request.ticketNo,
      title: request.title,
      oldTechnicianId: currentAssignment.technicianId,
      newTechnicianId: technician.id
    };
  }

  private async assertEligibleTechnician(
    tx: Prisma.TransactionClient,
    technicianId: bigint
  ): Promise<Pick<User, 'id' | 'fullName'>> {
    const technician = await tx.user.findFirst({
      where: {
        id: technicianId,
        accountStatus: 'Active',
        role: { code: 'TECHNICIAN' }
      },
      select: {
        id: true,
        fullName: true
      }
    });

    if (!technician) {
      throw new BadRequestException({
        code: ERROR_CODES.TECHNICIAN_NOT_ELIGIBLE,
        message: 'Technician is not eligible for assignment',
        details: [
          {
            field: 'technicianId',
            messages: ['Technician is not eligible for assignment']
          }
        ]
      });
    }

    return technician;
  }

  private async notifyAssigned(payload: AssignmentNotificationPayload) {
    await Promise.all([
      this.notifications.create({
        recipientUserId: payload.newTechnicianId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.TASK_ASSIGNED,
        title: `Task assigned ${payload.ticketNo}`,
        message: `${payload.title} has been assigned to you.`
      }),
      this.notifications.create({
        recipientUserId: payload.requesterId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.REQUEST_ASSIGNED,
        title: `Request ${payload.ticketNo} assigned`,
        message: `${payload.title} has been assigned to a technician.`
      })
    ]);
  }

  private async notifyReassigned(payload: AssignmentNotificationPayload) {
    const notifications = [
      this.notifications.create({
        recipientUserId: payload.newTechnicianId,
        requestId: payload.id,
        type: NOTIFICATION_TYPES.TASK_ASSIGNED,
        title: `Task assigned ${payload.ticketNo}`,
        message: `${payload.title} has been assigned to you.`
      })
    ];

    if (payload.oldTechnicianId) {
      notifications.push(
        this.notifications.create({
          recipientUserId: payload.oldTechnicianId,
          requestId: payload.id,
          type: NOTIFICATION_TYPES.TASK_UNASSIGNED,
          title: `Task reassigned ${payload.ticketNo}`,
          message: `${payload.title} is no longer assigned to you.`
        })
      );
    }

    await Promise.all(notifications);
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
