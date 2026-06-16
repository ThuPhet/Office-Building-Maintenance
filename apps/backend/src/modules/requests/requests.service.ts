import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException
} from '@nestjs/common';
import {
  type Location,
  type MaintenanceRequest,
  type PriorityLevel,
  Prisma,
  type RequestAssignment,
  type RequestAttachment,
  type RequestCategory,
  type RequestStatus,
  type StatusHistory,
  type User,
  type WorkLog
} from '@prisma/client';

import {
  ACTIVE_ASSIGNMENT_STATUS_CODES,
  CLOSEOUT_REOPENABLE_STATUS_CODES,
  REJECTABLE_STATUS_CODES,
  REQUEST_STATUS,
  type RequestStatusCode
} from '../../common/constants/request-statuses.constant';
import { overdueWhere } from '../../common/lib/overdue';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { StorageAdapter, StoredFile } from '../../common/storage/storage.adapter';
import { STORAGE_ADAPTER } from '../../common/storage/storage.constants';
import { LocalFsStorageAdapter } from '../../common/storage/local-fs-storage.adapter';
import { validateUploadedFiles } from '../../common/upload/validate-uploaded-files';
import type { UploadedFile } from '../../common/upload/uploaded-file';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { SettingsService } from '../settings/settings.service';
import { CreateRequestPayloadDto } from './dto/create-request.dto';
import { ListMyRequestsQueryDto } from './dto/list-my-requests-query.dto';
import { ManagerAllRequestsQueryDto } from './dto/manager-all-requests-query.dto';
import { ManagerQueueQueryDto } from './dto/manager-queue-query.dto';
import { TechnicianTasksQueryDto } from './dto/technician-tasks-query.dto';
import type {
  AssignmentSummaryDto,
  CreateRequestResponseDto,
  ManagerAllRequestsResponseDto,
  ManagerQueueResponseDto,
  ManagerRequestDetailDto,
  ManagerRequestListItemDto,
  RequestAttachmentDto,
  RequestDetailDto,
  RequestListItemDto,
  RequestListResponseDto,
  RequestReferenceDto,
  RequestStatusHistoryDto,
  TechnicianTaskDetailDto,
  TechnicianTaskListItemDto,
  TechnicianTaskListResponseDto,
  WorkLogSummaryDto
} from './dto/request-response.dto';
import { TicketSequenceService } from './ticket-sequence.service';

type RequestListRecord = MaintenanceRequest & {
  currentStatus: RequestStatus;
  location: Location;
  reportedCategory?: RequestCategory | null;
  reportedPriority?: PriorityLevel | null;
  category?: RequestCategory | null;
  priority?: PriorityLevel | null;
  _count: {
    attachments: number;
  };
};

type ManagerRequestListRecord = RequestListRecord & {
  requester: Pick<User, 'id' | 'username' | 'fullName'>;
};

type ManagerAllRequestListRecord = ManagerRequestListRecord & {
  assignments: Array<
    Pick<RequestAssignment, 'id'> & {
      technician: Pick<User, 'id' | 'username' | 'fullName'>;
    }
  >;
};

type TechnicianTaskListRecord = ManagerRequestListRecord & {
  assignments: AssignmentRecord[];
};

type RequestDetailRecord = MaintenanceRequest & {
  requester: Pick<User, 'id' | 'username' | 'fullName'>;
  currentStatus: RequestStatus;
  location: Location;
  reportedCategory?: RequestCategory | null;
  reportedPriority?: PriorityLevel | null;
  category?: RequestCategory | null;
  priority?: PriorityLevel | null;
  attachments: RequestAttachment[];
  workStatusHistory: Array<
    StatusHistory & {
      fromStatus?: RequestStatus | null;
      toStatus: RequestStatus;
      changedByUser: Pick<User, 'id' | 'username' | 'fullName'>;
    }
  >;
  _count: {
    attachments: number;
  };
};

type AssignmentRecord = RequestAssignment & {
  technician: Pick<User, 'id' | 'username' | 'fullName'>;
  assignedByUser: Pick<User, 'id' | 'username' | 'fullName'>;
  unassignedByUser?: Pick<User, 'id' | 'username' | 'fullName'> | null;
};

type WorkLogRecord = WorkLog & {
  loggedByUser: Pick<User, 'id' | 'username' | 'fullName'>;
};

type ManagerRequestDetailRecord = RequestDetailRecord & {
  assignments: AssignmentRecord[];
};

type TechnicianAssignmentRecord = AssignmentRecord & {
  workLogs: WorkLogRecord[];
};

type TechnicianTaskRecord = RequestDetailRecord & {
  assignments: TechnicianAssignmentRecord[];
};

const ASSIGNMENT_INCLUDE = Prisma.validator<Prisma.RequestAssignmentInclude>()({
  technician: {
    select: { id: true, username: true, fullName: true }
  },
  assignedByUser: {
    select: { id: true, username: true, fullName: true }
  },
  unassignedByUser: {
    select: { id: true, username: true, fullName: true }
  }
});

const TECHNICIAN_ASSIGNMENT_INCLUDE =
  Prisma.validator<Prisma.RequestAssignmentInclude>()({
    ...ASSIGNMENT_INCLUDE,
    workLogs: {
      include: {
        loggedByUser: {
          select: { id: true, username: true, fullName: true }
        }
      },
      orderBy: { loggedAt: 'asc' }
    }
  });

@Injectable()
export class RequestsService {
  private readonly logger = new Logger(RequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ticketSequence: TicketSequenceService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
    @Inject(STORAGE_ADAPTER)
    private readonly storage: StorageAdapter
  ) {}

  async create(
    payload: CreateRequestPayloadDto,
    files: UploadedFile[],
    requester: AuthenticatedUser
  ): Promise<CreateRequestResponseDto> {
    validateUploadedFiles(files);
    const defaultPriority = payload.reportedPriorityId
      ? null
      : await this.settings.getDefaultPriority();

    if (!payload.reportedPriorityId && !defaultPriority) {
      throw new InternalServerErrorException('Default priority is unavailable');
    }

    await this.assertReferencesExist(payload);

    const submittedStatus = await this.prisma.requestStatus.findUnique({
      where: { code: REQUEST_STATUS.Submitted }
    });

    if (!submittedStatus) {
      throw new InternalServerErrorException('Missing Submitted status');
    }

    const requesterId = BigInt(requester.userId);
    const storedFiles: StoredFile[] = [];

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const ticketNo = await this.ticketSequence.nextTicketNo(tx);
        const request = await tx.maintenanceRequest.create({
          data: {
            requesterId,
            locationId: BigInt(payload.locationId),
            reportedCategoryId: payload.reportedCategoryId
              ? BigInt(payload.reportedCategoryId)
              : null,
            reportedPriorityId: payload.reportedPriorityId
              ? BigInt(payload.reportedPriorityId)
              : defaultPriority?.id ?? null,
            currentStatusId: submittedStatus.id,
            ticketNo,
            title: payload.title.trim(),
            description: payload.description?.trim() || null
          }
        });

        await tx.statusHistory.create({
          data: {
            requestId: request.id,
            fromStatusId: null,
            toStatusId: submittedStatus.id,
            changedByUserId: requesterId,
            note: 'Request submitted'
          }
        });

        const attachments: RequestAttachment[] = [];

        for (const file of files) {
          const stored = await this.storage.save(
            `requests/${request.id.toString()}`,
            file
          );
          storedFiles.push(stored);

          const attachment = await tx.requestAttachment.create({
            data: {
              requestId: request.id,
              uploadedByUserId: requesterId,
              attachmentType: 'REQUESTER_EVIDENCE',
              originalFileName: stored.originalName,
              storedFilePath: stored.storedPath,
              mimeType: stored.mimeType,
              fileSizeBytes: BigInt(stored.size)
            }
          });
          attachments.push(attachment);
        }

        return { request, attachments };
      });

      await this.notifyManagers(result.request).catch((error) =>
        this.logger.warn(`Manager notification skipped: ${this.message(error)}`)
      );

      return {
        id: result.request.id.toString(),
        ticketNo: result.request.ticketNo,
        status: REQUEST_STATUS.Submitted,
        createdAt: result.request.createdAt.toISOString(),
        attachments: result.attachments.map((attachment) =>
          this.toAttachmentDto(attachment, result.request.id)
        )
      };
    } catch (error) {
      await Promise.all(
        storedFiles.map((file) =>
          this.storage.remove(file.storedPath).catch(() => undefined)
        )
      );

      if (this.isPrismaKnownError(error) && error.code === 'P2003') {
        throw new BadRequestException({
          message: 'Request references invalid master data',
          details: { field: 'payload' }
        });
      }

      throw error;
    }
  }

  async listMyRequests(
    query: ListMyRequestsQueryDto,
    user: AuthenticatedUser
  ): Promise<RequestListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 100);
    const where: Prisma.MaintenanceRequestWhereInput = {
      requesterId: BigInt(user.userId)
    };

    if (query.status) {
      where.currentStatus = { code: query.status };
    }

    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: {
          currentStatus: true,
          location: true,
          reportedCategory: true,
          reportedPriority: true,
          _count: { select: { attachments: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.maintenanceRequest.count({ where })
    ]);

    return {
      items: items.map((item) => this.toListItem(item)),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async listForManagerQueue(
    query: ManagerQueueQueryDto
  ): Promise<ManagerQueueResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const status = query.status ?? REQUEST_STATUS.Submitted;
    const and: Prisma.MaintenanceRequestWhereInput[] = [
      { currentStatus: { code: status } }
    ];

    if (query.search?.trim()) {
      const search = query.search.trim();
      and.push({
        OR: [
          { ticketNo: { contains: search } },
          { title: { contains: search } },
          { requester: { fullName: { contains: search } } }
        ]
      });
    }

    if (query.priorityId) {
      const priorityId = BigInt(query.priorityId);
      and.push({
        OR: [{ reportedPriorityId: priorityId }, { priorityId }]
      });
    }

    const where: Prisma.MaintenanceRequestWhereInput = { AND: and };

    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: {
          requester: {
            select: { id: true, username: true, fullName: true }
          },
          currentStatus: true,
          location: true,
          reportedCategory: true,
          reportedPriority: true,
          category: true,
          priority: true,
          _count: { select: { attachments: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.maintenanceRequest.count({ where })
    ]);

    return {
      items: items.map((item) => this.toManagerListItem(item)),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async listForManagerAll(
    query: ManagerAllRequestsQueryDto
  ): Promise<ManagerAllRequestsResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const and: Prisma.MaintenanceRequestWhereInput[] = [];

    if (query.status?.length) {
      and.push({ currentStatus: { code: { in: query.status } } });
    }

    if (query.priorityId) {
      const priorityId = BigInt(query.priorityId);
      and.push({ OR: [{ priorityId }, { reportedPriorityId: priorityId }] });
    }

    if (query.categoryId) {
      const categoryId = BigInt(query.categoryId);
      and.push({ OR: [{ categoryId }, { reportedCategoryId: categoryId }] });
    }

    if (query.locationId) {
      and.push({ locationId: BigInt(query.locationId) });
    }

    if (query.technicianId) {
      and.push({
        assignments: {
          some: {
            technicianId: BigInt(query.technicianId),
            ...(query.assignmentScope === 'active' ? { isActive: true } : {})
          }
        }
      });
    }

    if (query.from || query.to) {
      and.push({
        createdAt: {
          ...(query.from ? { gte: new Date(query.from) } : {}),
          ...(query.to ? { lte: new Date(query.to) } : {})
        }
      });
    }

    if (query.overdue) {
      and.push(overdueWhere(new Date()));
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      and.push({
        OR: [
          { ticketNo: { contains: search } },
          { title: { contains: search } },
          { requester: { fullName: { contains: search } } }
        ]
      });
    }

    const where: Prisma.MaintenanceRequestWhereInput =
      and.length > 0 ? { AND: and } : {};

    const orderBy = this.managerAllRequestsOrderBy(query.sort);

    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: {
          requester: {
            select: { id: true, username: true, fullName: true }
          },
          currentStatus: true,
          location: true,
          reportedCategory: true,
          reportedPriority: true,
          category: true,
          priority: true,
          assignments: {
            where: { isActive: true },
            include: {
              technician: {
                select: { id: true, username: true, fullName: true }
              }
            },
            orderBy: { assignedAt: 'desc' },
            take: 1
          },
          _count: { select: { attachments: true } }
        },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.maintenanceRequest.count({ where })
    ]);

    return {
      items: items.map((item) => this.toManagerListItem(item)),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async listForTechnician(
    query: TechnicianTasksQueryDto,
    user: AuthenticatedUser
  ): Promise<TechnicianTaskListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 10, 100);
    const technicianId = BigInt(user.userId);
    const and: Prisma.MaintenanceRequestWhereInput[] = [
      {
        assignments: {
          some: {
            technicianId,
            isActive: true
          }
        }
      }
    ];

    if (query.status) {
      and.push({ currentStatus: { code: query.status } });
    }

    if (query.priorityId) {
      and.push({ priorityId: BigInt(query.priorityId) });
    }

    const where: Prisma.MaintenanceRequestWhereInput = { AND: and };

    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: {
          requester: {
            select: { id: true, username: true, fullName: true }
          },
          currentStatus: true,
          location: true,
          reportedCategory: true,
          reportedPriority: true,
          category: true,
          priority: true,
          assignments: {
            where: {
              technicianId,
              isActive: true
            },
            include: ASSIGNMENT_INCLUDE,
            take: 1
          },
          _count: { select: { attachments: true } }
        },
        orderBy: [
          { dueAt: 'asc' },
          { priority: { weight: 'asc' } },
          { createdAt: 'desc' }
        ],
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.maintenanceRequest.count({ where })
    ]);

    return {
      items: items.map((item) => this.toTechnicianTaskListItem(item)),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async assertVisibilityFor(
    requestId: number,
    user: AuthenticatedUser
  ): Promise<void> {
    const id = BigInt(requestId);

    if (user.role === 'MANAGER') {
      const request = await this.prisma.maintenanceRequest.findUnique({
        where: { id },
        select: { id: true }
      });

      if (!request) {
        throw new NotFoundException('Request not found');
      }

      return;
    }

    if (user.role === 'EMPLOYEE') {
      const request = await this.prisma.maintenanceRequest.findFirst({
        where: {
          id,
          requesterId: BigInt(user.userId)
        },
        select: { id: true }
      });

      if (!request) {
        throw new NotFoundException('Request not found');
      }

      return;
    }

    const request = await this.prisma.maintenanceRequest.findFirst({
      where: {
        id,
        assignments: {
          some: {
            technicianId: BigInt(user.userId),
            isActive: true
          }
        }
      },
      select: { id: true }
    });

    if (!request) {
      throw new ForbiddenException('Task is not assigned to current technician');
    }
  }

  async getMyRequestDetail(
    id: number,
    user: AuthenticatedUser
  ): Promise<RequestDetailDto> {
    await this.assertVisibilityFor(id, user);

    const request = await this.prisma.maintenanceRequest.findFirst({
      where: {
        id: BigInt(id),
        requesterId: BigInt(user.userId)
      },
      include: {
        requester: {
          select: { id: true, username: true, fullName: true }
        },
        currentStatus: true,
        location: true,
        reportedCategory: true,
        reportedPriority: true,
        attachments: {
          orderBy: { uploadedAt: 'asc' }
        },
        workStatusHistory: {
          include: {
            fromStatus: true,
            toStatus: true,
            changedByUser: {
              select: { id: true, username: true, fullName: true }
            }
          },
          orderBy: { changedAt: 'asc' }
        },
        _count: { select: { attachments: true } }
      }
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    return this.toDetail(request);
  }

  async getDetailForManager(
    id: number,
    user?: AuthenticatedUser
  ): Promise<ManagerRequestDetailDto> {
    if (user) {
      await this.assertVisibilityFor(id, user);
    }

    const request = await this.prisma.maintenanceRequest.findFirst({
      where: { id: BigInt(id) },
      include: {
        requester: {
          select: { id: true, username: true, fullName: true }
        },
        currentStatus: true,
        location: true,
        reportedCategory: true,
        reportedPriority: true,
        category: true,
        priority: true,
        attachments: {
          orderBy: { uploadedAt: 'asc' }
        },
        workStatusHistory: {
          include: {
            fromStatus: true,
            toStatus: true,
            changedByUser: {
              select: { id: true, username: true, fullName: true }
            }
          },
          orderBy: { changedAt: 'asc' }
        },
        assignments: {
          include: ASSIGNMENT_INCLUDE,
          orderBy: { assignedAt: 'asc' }
        },
        _count: { select: { attachments: true } }
      }
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    return this.toManagerDetail(request);
  }

  async getDetailForTechnician(
    id: number,
    user: AuthenticatedUser
  ): Promise<TechnicianTaskDetailDto> {
    await this.assertVisibilityFor(id, user);

    const technicianId = BigInt(user.userId);
    const request = await this.prisma.maintenanceRequest.findFirst({
      where: {
        id: BigInt(id),
        assignments: {
          some: {
            technicianId,
            isActive: true
          }
        }
      },
      include: {
        requester: {
          select: { id: true, username: true, fullName: true }
        },
        currentStatus: true,
        location: true,
        reportedCategory: true,
        reportedPriority: true,
        category: true,
        priority: true,
        attachments: {
          orderBy: { uploadedAt: 'asc' }
        },
        workStatusHistory: {
          include: {
            fromStatus: true,
            toStatus: true,
            changedByUser: {
              select: { id: true, username: true, fullName: true }
            }
          },
          orderBy: { changedAt: 'asc' }
        },
        assignments: {
          where: {
            technicianId,
            isActive: true
          },
          include: TECHNICIAN_ASSIGNMENT_INCLUDE,
          take: 1
        },
        _count: { select: { attachments: true } }
      }
    });

    if (!request) {
      throw new ForbiddenException('Task is not assigned to current technician');
    }

    return this.toTechnicianTaskDetail(request);
  }

  async getMyRequestAttachmentFile(
    requestId: number,
    attachmentId: number,
    user: AuthenticatedUser
  ) {
    const attachment = await this.prisma.requestAttachment.findFirst({
      where: {
        id: BigInt(attachmentId),
        requestId: BigInt(requestId),
        request: {
          requesterId: BigInt(user.userId)
        }
      }
    });

    if (!attachment?.storedFilePath) {
      throw new NotFoundException('Attachment not found');
    }

    if (!(this.storage instanceof LocalFsStorageAdapter)) {
      throw new InternalServerErrorException('Attachment storage unavailable');
    }

    return {
      absolutePath: this.storage.resolveStoredPath(attachment.storedFilePath),
      mimeType: attachment.mimeType
    };
  }

  async getManagerRequestAttachmentFile(requestId: number, attachmentId: number) {
    const attachment = await this.prisma.requestAttachment.findFirst({
      where: {
        id: BigInt(attachmentId),
        requestId: BigInt(requestId)
      }
    });

    if (!attachment?.storedFilePath) {
      throw new NotFoundException('Attachment not found');
    }

    if (!(this.storage instanceof LocalFsStorageAdapter)) {
      throw new InternalServerErrorException('Attachment storage unavailable');
    }

    return {
      absolutePath: this.storage.resolveStoredPath(attachment.storedFilePath),
      mimeType: attachment.mimeType
    };
  }

  async getTechnicianRequestAttachmentFile(
    requestId: number,
    attachmentId: number,
    user: AuthenticatedUser
  ) {
    const attachment = await this.prisma.requestAttachment.findFirst({
      where: {
        id: BigInt(attachmentId),
        requestId: BigInt(requestId),
        request: {
          assignments: {
            some: {
              technicianId: BigInt(user.userId),
              isActive: true
            }
          }
        }
      }
    });

    if (!attachment?.storedFilePath) {
      throw new NotFoundException('Attachment not found');
    }

    if (!(this.storage instanceof LocalFsStorageAdapter)) {
      throw new InternalServerErrorException('Attachment storage unavailable');
    }

    return {
      absolutePath: this.storage.resolveStoredPath(attachment.storedFilePath),
      mimeType: attachment.mimeType
    };
  }

  private async assertReferencesExist(payload: CreateRequestPayloadDto) {
    const [location, category, priority] = await Promise.all([
      this.prisma.location.findFirst({
        where: { id: BigInt(payload.locationId), isActive: true }
      }),
      payload.reportedCategoryId
        ? this.prisma.requestCategory.findFirst({
            where: {
              id: BigInt(payload.reportedCategoryId),
              isActive: true
            }
          })
        : Promise.resolve(true),
      payload.reportedPriorityId
        ? this.prisma.priorityLevel.findFirst({
            where: {
              id: BigInt(payload.reportedPriorityId),
              isActive: true
            }
          })
        : Promise.resolve(true)
    ]);

    if (!location) {
      throw new BadRequestException({
        message: 'Location is not available',
        details: { field: 'payload.locationId' }
      });
    }

    if (!category) {
      throw new BadRequestException({
        message: 'Category is not available',
        details: { field: 'payload.reportedCategoryId' }
      });
    }

    if (!priority) {
      throw new BadRequestException({
        message: 'Priority is not available',
        details: { field: 'payload.reportedPriorityId' }
      });
    }
  }

  private async notifyManagers(request: MaintenanceRequest) {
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
          requestId: request.id,
          type: NOTIFICATION_TYPES.REQUEST_SUBMITTED,
          title: `New request ${request.ticketNo}`,
          message: `${request.title} was submitted by an employee.`
        })
      )
    );
  }

  private toDetail(
    request: RequestDetailRecord,
    attachmentScope: 'employee' | 'manager' | 'technician' = 'employee'
  ): RequestDetailDto {
    return {
      ...this.toListItem(request),
      description: request.description ?? undefined,
      requester: {
        id: request.requester.id.toString(),
        username: request.requester.username,
        fullName: request.requester.fullName
      },
      attachments: request.attachments.map((attachment) =>
        this.toAttachmentDto(attachment, request.id, attachmentScope)
      ),
      statusHistory: request.workStatusHistory.map((history) =>
        this.toStatusHistoryDto(history)
      )
    };
  }

  private toManagerDetail(
    request: ManagerRequestDetailRecord
  ): ManagerRequestDetailDto {
    const detail = this.toDetail(request, 'manager');
    const activeAssignment =
      request.assignments.find((assignment) => assignment.isActive) ?? null;

    return {
      ...detail,
      activeAssignment: activeAssignment
        ? this.toAssignmentSummary(activeAssignment)
        : null,
      assignmentHistory: request.assignments.map((assignment) =>
        this.toAssignmentSummary(assignment)
      ),
      permissions: {
        canTriage: request.currentStatus.code === REQUEST_STATUS.Submitted,
        canReject: REJECTABLE_STATUS_CODES.includes(
          request.currentStatus.code as never
        ),
        canAssign:
          request.currentStatus.code === REQUEST_STATUS.InReview &&
          activeAssignment === null,
        canReassign:
          ACTIVE_ASSIGNMENT_STATUS_CODES.includes(
            request.currentStatus.code as never
          ) && activeAssignment !== null,
        canClose: request.currentStatus.code === REQUEST_STATUS.Resolved,
        canReopen: CLOSEOUT_REOPENABLE_STATUS_CODES.includes(
          request.currentStatus.code as never
        )
      }
    };
  }

  private toTechnicianTaskListItem(
    request: TechnicianTaskListRecord
  ): TechnicianTaskListItemDto {
    const activeAssignment = request.assignments[0];

    if (!activeAssignment) {
      throw new InternalServerErrorException('Missing active assignment');
    }

    return {
      ...this.toManagerListItem(request),
      activeAssignment: this.toAssignmentSummary(activeAssignment)
    };
  }

  private toTechnicianTaskDetail(
    request: TechnicianTaskRecord
  ): TechnicianTaskDetailDto {
    const activeAssignment = request.assignments[0];

    if (!activeAssignment) {
      throw new InternalServerErrorException('Missing active assignment');
    }

    const status = request.currentStatus.code;
    const evidence = request.attachments.filter((attachment) =>
      this.isTechnicianEvidence(attachment)
    );
    const requesterAttachments = request.attachments.filter(
      (attachment) => !this.isTechnicianEvidence(attachment)
    );

    return {
      ...this.toDetail(
        {
          ...request,
          attachments: requesterAttachments
        },
        'technician'
      ),
      activeAssignment: this.toAssignmentSummary(activeAssignment),
      permissions: {
        canStartWork: status === REQUEST_STATUS.Assigned,
        canPutOnHold: status === REQUEST_STATUS.InProgress,
        canResumeWork: status === REQUEST_STATUS.OnHold,
        canAddWorkLog: ACTIVE_ASSIGNMENT_STATUS_CODES.includes(status as never),
        canUploadEvidence: ACTIVE_ASSIGNMENT_STATUS_CODES.includes(
          status as never
        ),
        canResolve: status === REQUEST_STATUS.InProgress && evidence.length > 0
      },
      workLogs: activeAssignment.workLogs.map((workLog) =>
        this.toWorkLogDto(workLog)
      ),
      evidence: evidence.map((attachment) =>
        this.toAttachmentDto(attachment, request.id, 'technician')
      )
    };
  }

  private managerAllRequestsOrderBy(
    sort: ManagerAllRequestsQueryDto['sort']
  ): Prisma.MaintenanceRequestOrderByWithRelationInput[] {
    if (sort === 'dueAt') {
      return [{ dueAt: 'asc' }, { createdAt: 'desc' }];
    }

    if (sort === 'priority') {
      return [
        { priority: { weight: 'asc' } },
        { reportedPriority: { weight: 'asc' } },
        { createdAt: 'desc' }
      ];
    }

    return [{ createdAt: 'desc' }];
  }

  private toManagerListItem(
    request: ManagerRequestListRecord | ManagerAllRequestListRecord
  ): ManagerRequestListItemDto {
    const activeAssignment =
      'assignments' in request ? request.assignments[0] : null;

    return {
      ...this.toListItem(request),
      requester: {
        id: request.requester.id.toString(),
        username: request.requester.username,
        fullName: request.requester.fullName
      },
      updatedAt: request.updatedAt.toISOString(),
      activeAssignmentTechnician: activeAssignment
        ? this.toUserReference(activeAssignment.technician)
        : null
    };
  }

  private toListItem(request: RequestListRecord): RequestListItemDto {
    return {
      id: request.id.toString(),
      ticketNo: request.ticketNo,
      title: request.title,
      status: request.currentStatus.code as RequestStatusCode,
      location: this.toLocationReference(request.location),
      reportedCategory: request.reportedCategory
        ? this.toReference(request.reportedCategory)
        : undefined,
      reportedPriority: request.reportedPriority
        ? this.toReference(request.reportedPriority)
        : undefined,
      category: request.category ? this.toReference(request.category) : undefined,
      priority: request.priority ? this.toReference(request.priority) : undefined,
      createdAt: request.createdAt.toISOString(),
      dueAt: request.dueAt?.toISOString(),
      attachmentCount: request._count.attachments
    };
  }

  private toAttachmentDto(
    attachment: RequestAttachment,
    requestId: bigint,
    scope: 'employee' | 'manager' | 'technician' = 'employee'
  ): RequestAttachmentDto {
    const attachmentPath = `${requestId.toString()}/attachments/${attachment.id.toString()}`;
    const url =
      scope === 'manager'
        ? `/manager/requests/${attachmentPath}`
        : scope === 'technician'
          ? `/technician/assignments/${attachmentPath}`
          : `/employee/requests/${attachmentPath}`;

    return {
      id: attachment.id.toString(),
      attachmentType: attachment.attachmentType ?? undefined,
      originalFileName: attachment.originalFileName ?? undefined,
      mimeType: attachment.mimeType ?? undefined,
      fileSizeBytes: attachment.fileSizeBytes?.toString(),
      uploadedAt: attachment.uploadedAt.toISOString(),
      url
    };
  }

  private toAssignmentSummary(
    assignment: AssignmentRecord
  ): AssignmentSummaryDto {
    return {
      id: assignment.id.toString(),
      technician: this.toUserReference(assignment.technician),
      assignedBy: this.toUserReference(assignment.assignedByUser),
      assignedAt: assignment.assignedAt.toISOString(),
      assignmentNote: assignment.assignmentNote ?? undefined,
      isActive: assignment.isActive,
      unassignedAt: assignment.unassignedAt?.toISOString(),
      unassignedBy: assignment.unassignedByUser
        ? this.toUserReference(assignment.unassignedByUser)
        : undefined,
      unassignmentReason: assignment.unassignmentReason ?? undefined
    };
  }

  private toStatusHistoryDto(
    history: StatusHistory & {
      fromStatus?: RequestStatus | null;
      toStatus: RequestStatus;
      changedByUser: Pick<User, 'id' | 'username' | 'fullName'>;
    }
  ): RequestStatusHistoryDto {
    return {
      id: history.id.toString(),
      fromStatus: history.fromStatus?.code as RequestStatusCode | undefined,
      toStatus: history.toStatus.code as RequestStatusCode,
      changedByUser: {
        id: history.changedByUser.id.toString(),
        username: history.changedByUser.username,
        fullName: history.changedByUser.fullName
      },
      note: history.note ?? undefined,
      changedAt: history.changedAt.toISOString()
    };
  }

  private toWorkLogDto(workLog: WorkLogRecord): WorkLogSummaryDto {
    return {
      id: workLog.id.toString(),
      logNote: workLog.logNote,
      timeSpentMinutes: workLog.timeSpentMinutes,
      loggedAt: workLog.loggedAt.toISOString(),
      loggedByUser: this.toUserReference(workLog.loggedByUser)
    };
  }

  private isTechnicianEvidence(attachment: RequestAttachment) {
    return attachment.attachmentType?.startsWith('TECHNICIAN_EVIDENCE') ?? false;
  }

  private toLocationReference(location: Location): RequestReferenceDto {
    return {
      id: location.id.toString(),
      code: location.roomCode,
      name: `${location.roomCode} - ${location.roomName}`
    };
  }

  private toReference(record: RequestCategory | PriorityLevel) {
    return {
      id: record.id.toString(),
      code: record.code,
      name: record.name
    };
  }

  private toUserReference(user: Pick<User, 'id' | 'username' | 'fullName'>) {
    return {
      id: user.id.toString(),
      username: user.username,
      fullName: user.fullName
    };
  }

  private isPrismaKnownError(
    error: unknown
  ): error is Prisma.PrismaClientKnownRequestError {
    return error instanceof Prisma.PrismaClientKnownRequestError;
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
