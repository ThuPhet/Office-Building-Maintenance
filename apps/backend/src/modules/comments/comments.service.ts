import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import type { Prisma, RequestComment, User } from '@prisma/client';

import { ERROR_CODES } from '../../common/constants/error-codes.constant';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from '../notifications/notifications.constants';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestsService } from '../requests/requests.service';
import type {
  RequestCommentDto,
  RequestCommentsResponseDto
} from './dto/comment-response.dto';
import type { ListCommentsQueryDto } from './dto/list-comments-query.dto';
import type { PostCommentDto } from './dto/post-comment.dto';

type CommentRecord = RequestComment & {
  author: Pick<User, 'id' | 'username' | 'fullName'>;
};

interface CommentNotificationPayload {
  recipientUserId: bigint;
  requestId: bigint;
  ticketNo: string;
  title: string;
}

@Injectable()
export class CommentsService {
  private readonly logger = new Logger(CommentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly requestsService: RequestsService
  ) {}

  async list(
    requestId: number,
    query: ListCommentsQueryDto,
    user: AuthenticatedUser
  ): Promise<RequestCommentsResponseDto> {
    await this.requestsService.assertVisibilityFor(requestId, user);

    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 50, 100);
    const where: Prisma.RequestCommentWhereInput = {
      requestId: BigInt(requestId)
    };

    const [comments, total] = await Promise.all([
      this.prisma.requestComment.findMany({
        where,
        include: {
          author: {
            select: { id: true, username: true, fullName: true }
          }
        },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.requestComment.count({ where })
    ]);

    return {
      items: this.toThread(comments),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async post(
    requestId: number,
    dto: PostCommentDto,
    user: AuthenticatedUser
  ): Promise<RequestCommentDto> {
    await this.requestsService.assertVisibilityFor(requestId, user);

    const result = await this.prisma.$transaction(async (tx) => {
      const request = await tx.maintenanceRequest.findUniqueOrThrow({
        where: { id: BigInt(requestId) },
        select: {
          id: true,
          requesterId: true,
          ticketNo: true,
          title: true,
          assignments: {
            where: { isActive: true },
            select: { technicianId: true },
            take: 1
          }
        }
      });

      const parentComment = dto.parentCommentId
        ? await tx.requestComment.findFirst({
            where: {
              id: BigInt(dto.parentCommentId),
              requestId: request.id
            }
          })
        : null;

      if (dto.parentCommentId && (!parentComment || parentComment.parentCommentId)) {
        throw new UnprocessableEntityException({
          code: ERROR_CODES.INVALID_REPLY_TARGET,
          message: 'Replies can only target a top-level comment on the same request',
          details: { parentCommentId: dto.parentCommentId }
        });
      }

      const createdComment = await tx.requestComment.create({
        data: {
          requestId: request.id,
          authorUserId: BigInt(user.userId),
          parentCommentId: parentComment?.id ?? null,
          content: dto.content.trim()
        }
      });

      const recipients = new Set<bigint>();
      recipients.add(request.requesterId);

      const activeTechnicianId = request.assignments[0]?.technicianId;

      if (activeTechnicianId) {
        recipients.add(activeTechnicianId);
      }

      if (parentComment) {
        recipients.add(parentComment.authorUserId);
      }

      recipients.delete(BigInt(user.userId));

      return {
        createdCommentId: createdComment.id,
        notificationPayloads: Array.from(recipients).map((recipientUserId) => ({
          recipientUserId,
          requestId: request.id,
          ticketNo: request.ticketNo,
          title: request.title
        }))
      };
    });

    await this.createNotifications(result.notificationPayloads).catch((error) =>
      this.logger.warn(`Comment notification skipped: ${this.message(error)}`)
    );

    const created = await this.prisma.requestComment.findUniqueOrThrow({
      where: { id: result.createdCommentId },
      include: {
        author: {
          select: { id: true, username: true, fullName: true }
        }
      }
    });

    return this.toDto(created, []);
  }

  private async createNotifications(
    payloads: CommentNotificationPayload[]
  ): Promise<void> {
    await Promise.all(
      payloads.map((payload) =>
        this.notifications.create({
          recipientUserId: payload.recipientUserId,
          requestId: payload.requestId,
          type: NOTIFICATION_TYPES.COMMENT_ADDED,
          title: `New comment on ${payload.ticketNo}`,
          message: `${payload.title} has a new comment.`
        })
      )
    );
  }

  private toThread(comments: CommentRecord[]): RequestCommentDto[] {
    const repliesByParent = new Map<string, CommentRecord[]>();
    const parents: CommentRecord[] = [];

    comments.forEach((comment) => {
      if (comment.parentCommentId) {
        const parentId = comment.parentCommentId.toString();
        const replies = repliesByParent.get(parentId) ?? [];
        replies.push(comment);
        repliesByParent.set(parentId, replies);
      } else {
        parents.push(comment);
      }
    });

    return parents.map((parent) =>
      this.toDto(parent, repliesByParent.get(parent.id.toString()) ?? [])
    );
  }

  private toDto(
    comment: CommentRecord,
    replies: CommentRecord[]
  ): RequestCommentDto {
    return {
      id: comment.id.toString(),
      requestId: comment.requestId.toString(),
      parentCommentId: comment.parentCommentId?.toString(),
      author: {
        id: comment.author.id.toString(),
        username: comment.author.username,
        fullName: comment.author.fullName
      },
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
      isEdited: comment.isEdited,
      replies: replies.map((reply) => this.toDto(reply, []))
    };
  }

  private message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
