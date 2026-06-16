import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException
} from '@nestjs/common';
import { Prisma, type RegistrationRequest, type User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

import {
  PUBLIC_REGISTRATION_ROLE_CODES,
  type PublicRegistrationRoleCode,
  REGISTRATION_REQUEST_STATUS,
  type RegistrationRequestStatus
} from '../../common/constants/registration.constants';
import { BCRYPT_COST } from '../../common/constants/security.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { ListRegistrationRequestsQueryDto } from './dto/list-registration-requests-query.dto';
import { RegisterRequestDto } from './dto/register-request.dto';
import { RejectRegistrationRequestDto } from './dto/reject-registration-request.dto';
import type {
  ApproveRegistrationRequestResponseDto,
  RegisterRequestResponseDto,
  RegistrationRequestDetailDto,
  RegistrationRequestListItemDto,
  RegistrationRequestListResponseDto,
  RejectRegistrationRequestResponseDto
} from './dto/registration-request-response.dto';

type RegistrationPrismaClient = PrismaService | Prisma.TransactionClient;

type RegistrationRequestWithReviewer = RegistrationRequest & {
  reviewedBy?: Pick<User, 'id' | 'username' | 'fullName'> | null;
};

@Injectable()
export class RegistrationRequestsService {
  private readonly logger = new Logger(RegistrationRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService
  ) {}

  async create(dto: RegisterRequestDto): Promise<RegisterRequestResponseDto> {
    const normalized = this.normalizeRegisterRequest(dto);

    if (!this.isPublicRegistrationRole(normalized.requestedRole)) {
      throw new UnprocessableEntityException({
        message: 'Requested role is not allowed',
        details: { field: 'requestedRole' }
      });
    }

    await this.assertNotDuplicate(
      this.prisma,
      normalized.username,
      normalized.email
    );

    const passwordHash = await bcrypt.hash(normalized.password, BCRYPT_COST);
    const created = await this.prisma.registrationRequest.create({
      data: {
        fullName: normalized.fullName,
        username: normalized.username,
        email: normalized.email,
        phone: normalized.phone,
        department: normalized.department,
        requestedRoleCode: normalized.requestedRole,
        passwordHash,
        status: REGISTRATION_REQUEST_STATUS.PendingApproval
      }
    });

    await this.notifyManagers(created);

    return {
      id: created.id.toString(),
      status: created.status as RegistrationRequestStatus,
      createdAt: created.createdAt.toISOString()
    };
  }

  async listForManager(
    query: ListRegistrationRequestsQueryDto
  ): Promise<RegistrationRequestListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const where = this.buildListWhere(query);

    const [items, total] = await Promise.all([
      this.prisma.registrationRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.registrationRequest.count({ where })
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

  async getByIdForManager(id: number): Promise<RegistrationRequestDetailDto> {
    const request = await this.prisma.registrationRequest.findUnique({
      where: { id: BigInt(id) },
      include: {
        reviewedBy: {
          select: {
            id: true,
            username: true,
            fullName: true
          }
        }
      }
    });

    if (!request) {
      throw new NotFoundException('Registration request not found');
    }

    return this.toDetail(request);
  }

  async approve(
    id: number,
    manager: AuthenticatedUser
  ): Promise<ApproveRegistrationRequestResponseDto> {
    const requestId = BigInt(id);
    const managerId = BigInt(manager.userId);

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const request = await tx.registrationRequest.findUnique({
          where: { id: requestId }
        });

        if (!request) {
          throw new NotFoundException('Registration request not found');
        }

        if (request.status !== REGISTRATION_REQUEST_STATUS.PendingApproval) {
          throw new ConflictException({
            message: 'Only PendingApproval requests can be approved',
            details: { field: 'status' }
          });
        }

        if (!this.isPublicRegistrationRole(request.requestedRoleCode)) {
          throw new InternalServerErrorException('Requested role is invalid');
        }

        await this.assertUserNotDuplicate(tx, request.username, request.email);

        const role = await tx.role.findUnique({
          where: { code: request.requestedRoleCode }
        });

        if (!role) {
          throw new InternalServerErrorException('Requested role is missing');
        }

        const user = await tx.user.create({
          data: {
            roleId: role.id,
            username: request.username,
            email: request.email,
            passwordHash: request.passwordHash,
            fullName: request.fullName,
            phone: request.phone,
            accountStatus: 'Active'
          }
        });

        const updated = await tx.registrationRequest.updateMany({
          where: {
            id: requestId,
            status: REGISTRATION_REQUEST_STATUS.PendingApproval
          },
          data: {
            status: REGISTRATION_REQUEST_STATUS.Approved,
            reviewedByUserId: managerId,
            reviewedAt: new Date()
          }
        });

        if (updated.count !== 1) {
          throw new ConflictException({
            message: 'Only PendingApproval requests can be approved',
            details: { field: 'status' }
          });
        }

        return {
          user,
          requestedRole: request.requestedRoleCode
        };
      });

      await this.notifyAccountApproved(
        result.user.id,
        result.user.username
      );

      return {
        user: {
          id: result.user.id.toString(),
          username: result.user.username,
          role: result.requestedRole
        }
      };
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw this.createDuplicateConflict(
          this.resolveUniqueConstraintField(error)
        );
      }

      throw error;
    }
  }

  async reject(
    id: number,
    dto: RejectRegistrationRequestDto,
    manager: AuthenticatedUser
  ): Promise<RejectRegistrationRequestResponseDto> {
    const requestId = BigInt(id);
    const updated = await this.prisma.registrationRequest.updateMany({
      where: {
        id: requestId,
        status: REGISTRATION_REQUEST_STATUS.PendingApproval
      },
      data: {
        status: REGISTRATION_REQUEST_STATUS.Rejected,
        rejectionReason: dto.reason.trim(),
        reviewedByUserId: BigInt(manager.userId),
        reviewedAt: new Date()
      }
    });

    if (updated.count !== 1) {
      const existing = await this.prisma.registrationRequest.findUnique({
        where: { id: requestId }
      });

      if (!existing) {
        throw new NotFoundException('Registration request not found');
      }

      throw new ConflictException({
        message: 'Only PendingApproval requests can be rejected',
        details: { field: 'status' }
      });
    }

    return {
      id: requestId.toString(),
      status: REGISTRATION_REQUEST_STATUS.Rejected
    };
  }

  private normalizeRegisterRequest(dto: RegisterRequestDto) {
    return {
      fullName: dto.fullName.trim(),
      username: dto.username.trim(),
      email: dto.email.trim().toLowerCase(),
      password: dto.password,
      phone: dto.phone?.trim() || undefined,
      department: dto.department?.trim() || undefined,
      requestedRole: dto.requestedRole
    };
  }

  private async assertNotDuplicate(
    client: RegistrationPrismaClient,
    username: string,
    email: string
  ) {
    await this.assertUserNotDuplicate(client, username, email);

    const pendingRequest = await client.registrationRequest.findFirst({
      where: {
        status: REGISTRATION_REQUEST_STATUS.PendingApproval,
        OR: [{ username }, { email }]
      }
    });

    if (pendingRequest) {
      throw this.createDuplicateConflict(
        this.resolveDuplicateField(pendingRequest, username, email)
      );
    }
  }

  private async assertUserNotDuplicate(
    client: RegistrationPrismaClient,
    username: string,
    email: string
  ) {
    const existingUser = await client.user.findFirst({
      where: {
        OR: [{ username }, { email }]
      }
    });

    if (existingUser) {
      throw this.createDuplicateConflict(
        this.resolveDuplicateField(existingUser, username, email)
      );
    }
  }

  private buildListWhere(query: ListRegistrationRequestsQueryDto) {
    const where: Prisma.RegistrationRequestWhereInput = {};
    const search = query.search?.trim();

    if (query.status) {
      where.status = query.status;
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { username: { contains: search } },
        { email: { contains: search } }
      ];
    }

    return where;
  }

  private async notifyManagers(request: RegistrationRequest) {
    try {
      const managers = await this.prisma.user.findMany({
        where: {
          accountStatus: 'Active',
          role: {
            code: 'MANAGER'
          }
        }
      });

      await Promise.all(
        managers.map((manager) =>
          this.notifications.create({
            recipientUserId: manager.id,
            type: NOTIFICATION_TYPES.REGISTRATION_REQUEST_CREATED,
            title: 'New account registration request',
            message: `${request.fullName} requested a ${request.requestedRoleCode} account.`
          })
        )
      );
    } catch (error) {
      this.logger.warn(`Manager notification skipped: ${this.message(error)}`);
    }
  }

  private async notifyAccountApproved(userId: bigint, username: string) {
    try {
      await this.notifications.create({
        recipientUserId: userId,
        type: NOTIFICATION_TYPES.ACCOUNT_APPROVED,
        title: 'Your account has been approved',
        message: `You can now sign in with username ${username}.`
      });
    } catch (error) {
      this.logger.warn(`Approval notification skipped: ${this.message(error)}`);
    }
  }

  private createDuplicateConflict(field: 'username' | 'email') {
    return new ConflictException({
      message: 'Username or email already in use',
      details: { field }
    });
  }

  private resolveDuplicateField(
    record: { username: string; email: string },
    username: string,
    email: string
  ): 'username' | 'email' {
    if (record.username.toLowerCase() === username.toLowerCase()) {
      return 'username';
    }

    if (record.email.toLowerCase() === email.toLowerCase()) {
      return 'email';
    }

    return 'username';
  }

  private resolveUniqueConstraintField(
    error: Prisma.PrismaClientKnownRequestError
  ): 'username' | 'email' {
    const target = error.meta?.target;

    if (Array.isArray(target) && target.includes('email')) {
      return 'email';
    }

    return 'username';
  }

  private isUniqueConstraintError(
    error: unknown
  ): error is Prisma.PrismaClientKnownRequestError {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private isPublicRegistrationRole(
    role: string
  ): role is PublicRegistrationRoleCode {
    return PUBLIC_REGISTRATION_ROLE_CODES.includes(
      role as PublicRegistrationRoleCode
    );
  }

  private toListItem(
    request: RegistrationRequest
  ): RegistrationRequestListItemDto {
    return {
      id: request.id.toString(),
      fullName: request.fullName,
      username: request.username,
      email: request.email,
      requestedRole: request.requestedRoleCode as PublicRegistrationRoleCode,
      status: request.status as RegistrationRequestStatus,
      createdAt: request.createdAt.toISOString(),
      reviewedAt: request.reviewedAt?.toISOString()
    };
  }

  private toDetail(
    request: RegistrationRequestWithReviewer
  ): RegistrationRequestDetailDto {
    return {
      ...this.toListItem(request),
      phone: request.phone ?? undefined,
      department: request.department ?? undefined,
      rejectionReason: request.rejectionReason ?? undefined,
      reviewedBy: request.reviewedBy
        ? {
            id: request.reviewedBy.id.toString(),
            username: request.reviewedBy.username,
            fullName: request.reviewedBy.fullName
          }
        : undefined
    };
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
