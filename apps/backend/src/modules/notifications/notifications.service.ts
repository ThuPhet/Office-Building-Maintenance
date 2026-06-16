import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type {
  Notification,
  Prisma,
  UserNotificationPreference
} from '@prisma/client';

import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { NOTIFICATION_TYPES } from './notifications.constants';
import type { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import type {
  NotificationPreferencesDto,
  UpdateNotificationPreferencesDto
} from './dto/notification-preferences.dto';
import type {
  MarkAllNotificationsReadResponseDto,
  NotificationDto,
  NotificationListResponseDto
} from './dto/notification-response.dto';

interface CreateNotificationParams {
  recipientUserId: bigint;
  type: string;
  title: string;
  message: string;
  requestId?: bigint;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(
    query: ListNotificationsQueryDto,
    user: AuthenticatedUser
  ): Promise<NotificationListResponseDto> {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const where: Prisma.NotificationWhereInput = {
      recipientUserId: BigInt(user.userId)
    };

    if (query.status === 'read') {
      where.isRead = true;
    }

    if (query.status === 'unread') {
      where.isRead = false;
    }

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      this.prisma.notification.count({ where })
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      }
    };
  }

  async markRead(
    id: number,
    user: AuthenticatedUser
  ): Promise<NotificationDto> {
    const notification = await this.prisma.notification.findUnique({
      where: { id: BigInt(id) }
    });

    if (
      !notification ||
      notification.recipientUserId !== BigInt(user.userId)
    ) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.isRead) {
      return this.toDto(notification);
    }

    const updated = await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    return this.toDto(updated);
  }

  async markAllRead(
    user: AuthenticatedUser
  ): Promise<MarkAllNotificationsReadResponseDto> {
    const result = await this.prisma.notification.updateMany({
      where: {
        recipientUserId: BigInt(user.userId),
        isRead: false
      },
      data: {
        isRead: true,
        readAt: new Date()
      }
    });

    return { updatedCount: result.count };
  }

  async getPreferences(
    user: AuthenticatedUser
  ): Promise<NotificationPreferencesDto> {
    return this.getPreferencesForUserId(BigInt(user.userId));
  }

  async updatePreferences(
    dto: UpdateNotificationPreferencesDto,
    user: AuthenticatedUser
  ): Promise<NotificationPreferencesDto> {
    const userId = BigInt(user.userId);
    const current = await this.getPreferences(user);
    const definedUpdates = {
      ...(dto.newTaskAssigned !== undefined
        ? { newTaskAssigned: dto.newTaskAssigned }
        : {}),
      ...(dto.taskUpdates !== undefined ? { taskUpdates: dto.taskUpdates } : {}),
      ...(dto.overdueAlerts !== undefined
        ? { overdueAlerts: dto.overdueAlerts }
        : {}),
      ...(dto.weeklySummaryEmails !== undefined
        ? { weeklySummaryEmails: dto.weeklySummaryEmails }
        : {})
    };
    const next = {
      ...current,
      ...definedUpdates,
      eventGroups: {
        ...current.eventGroups,
        ...(dto.eventGroups ?? {})
      }
    };
    const preferenceInput = this.toPreferenceRecordInput(next);
    const preference = await this.prisma.userNotificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...preferenceInput
      },
      update: preferenceInput
    });

    return this.toPreferencesDto(preference);
  }

  async create(params: CreateNotificationParams): Promise<void> {
    try {
      const preferences = await this.getPreferencesForUserId(
        params.recipientUserId
      );

      if (!this.isEnabledForNotificationType(params.type, preferences)) {
        return;
      }

      await this.prisma.notification.create({
        data: {
          recipientUserId: params.recipientUserId,
          requestId: params.requestId,
          notificationType: params.type,
          title: params.title,
          message: params.message
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Notification create skipped: ${message}`);
    }
  }

  private toDto(notification: Notification): NotificationDto {
    return {
      id: notification.id.toString(),
      notificationType: notification.notificationType ?? undefined,
      title: notification.title ?? undefined,
      message: notification.message ?? undefined,
      requestId: notification.requestId?.toString(),
      isRead: notification.isRead,
      readAt: notification.readAt?.toISOString(),
      createdAt: notification.createdAt.toISOString()
    };
  }

  private defaultPreferences(): NotificationPreferencesDto {
    return {
      newTaskAssigned: true,
      taskUpdates: true,
      overdueAlerts: true,
      weeklySummaryEmails: false,
      eventGroups: {
        newMaintenanceRequests: true,
        taskAssigned: true,
        taskCompletion: true,
        systemAnnouncements: true
      }
    };
  }

  private toPreferencesDto(
    preference: UserNotificationPreference
  ): NotificationPreferencesDto {
    return {
      newTaskAssigned: preference.newTaskAssigned,
      taskUpdates: preference.taskUpdates,
      overdueAlerts: preference.overdueAlerts,
      weeklySummaryEmails: preference.weeklySummaryEmails,
      eventGroups: {
        newMaintenanceRequests: preference.newMaintenanceRequests ?? true,
        taskAssigned: preference.taskAssigned ?? true,
        taskCompletion: preference.taskCompletion ?? true,
        systemAnnouncements: preference.systemAnnouncements ?? true
      }
    };
  }

  private async getPreferencesForUserId(
    userId: bigint
  ): Promise<NotificationPreferencesDto> {
    const delegate = this.prisma.userNotificationPreference;

    if (!delegate?.findUnique) {
      return this.defaultPreferences();
    }

    const preference = await this.prisma.userNotificationPreference.findUnique({
      where: { userId }
    });

    return preference
      ? this.toPreferencesDto(preference)
      : this.defaultPreferences();
  }

  private toPreferenceRecordInput(preferences: NotificationPreferencesDto) {
    return {
      newTaskAssigned: preferences.newTaskAssigned,
      taskUpdates: preferences.taskUpdates,
      overdueAlerts: preferences.overdueAlerts,
      weeklySummaryEmails: preferences.weeklySummaryEmails,
      newMaintenanceRequests: preferences.eventGroups.newMaintenanceRequests,
      taskAssigned: preferences.eventGroups.taskAssigned,
      taskCompletion: preferences.eventGroups.taskCompletion,
      systemAnnouncements: preferences.eventGroups.systemAnnouncements
    };
  }

  private isEnabledForNotificationType(
    type: string,
    preferences: NotificationPreferencesDto
  ) {
    switch (type) {
      case NOTIFICATION_TYPES.REQUEST_SUBMITTED:
        return preferences.eventGroups.newMaintenanceRequests;
      case NOTIFICATION_TYPES.TASK_ASSIGNED:
        return (
          preferences.newTaskAssigned &&
          preferences.eventGroups.taskAssigned
        );
      case NOTIFICATION_TYPES.REQUEST_ASSIGNED:
      case NOTIFICATION_TYPES.TASK_UNASSIGNED:
        return preferences.taskUpdates && preferences.eventGroups.taskAssigned;
      case NOTIFICATION_TYPES.REQUEST_RESOLVED:
      case NOTIFICATION_TYPES.REQUEST_CLOSED:
        return preferences.taskUpdates && preferences.eventGroups.taskCompletion;
      case NOTIFICATION_TYPES.REGISTRATION_REQUEST_CREATED:
      case NOTIFICATION_TYPES.ACCOUNT_APPROVED:
        return preferences.eventGroups.systemAnnouncements;
      case NOTIFICATION_TYPES.REQUEST_TRIAGED:
      case NOTIFICATION_TYPES.REQUEST_REJECTED:
      case NOTIFICATION_TYPES.WORK_STATUS_CHANGED:
      case NOTIFICATION_TYPES.REQUEST_REOPENED:
      case NOTIFICATION_TYPES.COMMENT_ADDED:
        return preferences.taskUpdates;
      default:
        return true;
    }
  }
}
