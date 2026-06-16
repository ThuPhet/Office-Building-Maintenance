import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { createValidationPipe } from '../../src/common/pipes/validation.pipe';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { NOTIFICATION_TYPES } from '../../src/modules/notifications/notifications.constants';
import { NotificationsService } from '../../src/modules/notifications/notifications.service';

type RoleCode = 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';

interface MockUser {
  id: bigint;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  accountStatus: string;
  createdAt: Date;
  role: {
    id: bigint;
    code: RoleCode;
    name: string;
  };
}

interface MockNotification {
  id: bigint;
  recipientUserId: bigint;
  requestId?: bigint | null;
  notificationType?: string | null;
  title?: string | null;
  message?: string | null;
  isRead: boolean;
  readAt?: Date | null;
  createdAt: Date;
}

interface MockNotificationPreference {
  userId: bigint;
  newTaskAssigned: boolean;
  taskUpdates: boolean;
  overdueAlerts: boolean;
  weeklySummaryEmails: boolean;
  newMaintenanceRequests: boolean;
  taskAssigned: boolean;
  taskCompletion: boolean;
  systemAnnouncements: boolean;
}

const demoPassword = 'FacilityOS2026!';

describe('Notifications API (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let notifications: MockNotification[];
  let preferences: MockNotificationPreference[];
  let prismaMock: Record<string, any>;

  beforeAll(async () => {
    prismaMock = createPrismaMock();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(createValidationPipe());
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());

    await app.init();
  });

  beforeEach(() => {
    const passwordHash = bcrypt.hashSync(demoPassword, 4);
    users = [
      createUser(1n, 'employee.demo', 'EMPLOYEE', passwordHash),
      createUser(2n, 'technician.demo', 'TECHNICIAN', passwordHash)
    ];
    notifications = [
      createNotification(10n, 1n, false),
      createNotification(11n, 1n, true),
      createNotification(12n, 2n, false)
    ];
    preferences = [
      {
        userId: 1n,
        newTaskAssigned: true,
        taskUpdates: true,
        overdueAlerts: false,
        weeklySummaryEmails: false,
        newMaintenanceRequests: true,
        taskAssigned: true,
        taskCompletion: true,
        systemAnnouncements: true
      }
    ];
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists unread notifications only for the current user', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/notifications?status=unread')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).toEqual(
      expect.objectContaining({
        id: '10',
        isRead: false,
        notificationType: NOTIFICATION_TYPES.COMMENT_ADDED
      })
    );
    expect(response.body.data.meta.total).toBe(1);
  });

  it('marks only owned notifications as read', async () => {
    const token = await loginAs('employee.demo');

    const owned = await request(app.getHttpServer())
      .post('/api/v1/notifications/10/read')
      .set('Authorization', `Bearer ${token}`);
    const leaked = await request(app.getHttpServer())
      .post('/api/v1/notifications/12/read')
      .set('Authorization', `Bearer ${token}`);

    expect(owned.status).toBe(200);
    expect(notifications.find((item) => item.id === 10n)?.isRead).toBe(true);
    expect(leaked.status).toBe(404);
    expect(notifications.find((item) => item.id === 12n)?.isRead).toBe(false);
  });

  it('marks all unread notifications for the current user', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.updatedCount).toBe(1);
    expect(notifications.filter((item) => item.recipientUserId === 1n)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 10n, isRead: true }),
        expect.objectContaining({ id: 11n, isRead: true })
      ])
    );
    expect(notifications.find((item) => item.id === 12n)?.isRead).toBe(false);
  });

  it('returns saved notification preferences for the current user', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      newTaskAssigned: true,
      taskUpdates: true,
      overdueAlerts: false,
      weeklySummaryEmails: false,
      eventGroups: {
        newMaintenanceRequests: true,
        taskAssigned: true,
        taskCompletion: true,
        systemAnnouncements: true
      }
    });
  });

  it('returns default notification preferences when no row exists', async () => {
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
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
    });
  });

  it('upserts notification preferences for the current user', async () => {
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .patch('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({
        newTaskAssigned: false,
        weeklySummaryEmails: true,
        eventGroups: {
          taskAssigned: false
        }
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      newTaskAssigned: false,
      taskUpdates: true,
      overdueAlerts: true,
      weeklySummaryEmails: true,
      eventGroups: {
        newMaintenanceRequests: true,
        taskAssigned: false,
        taskCompletion: true,
        systemAnnouncements: true
      }
    });
    expect(preferences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: 2n,
          newTaskAssigned: false,
          weeklySummaryEmails: true,
          taskAssigned: false
        })
      ])
    );
  });

  it('suppresses matching notification event groups', async () => {
    const token = await loginAs('employee.demo');

    await request(app.getHttpServer())
      .patch('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventGroups: {
          newMaintenanceRequests: false
        }
      });

    prismaMock.notification.create.mockClear();
    await app.get(NotificationsService).create({
      recipientUserId: 1n,
      type: NOTIFICATION_TYPES.REQUEST_SUBMITTED,
      title: 'New request',
      message: 'A new request was submitted.'
    });

    expect(prismaMock.notification.create).not.toHaveBeenCalled();
  });

  function createPrismaMock() {
    return {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        )
      },
      notification: {
        findMany: jest.fn(({ where, skip = 0, take = 20 }: any) =>
          Promise.resolve(
            notifications
              .filter((item) => matchesNotificationWhere(item, where))
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
              .slice(skip, skip + take)
          )
        ),
        count: jest.fn(({ where }: any) =>
          Promise.resolve(
            notifications.filter((item) => matchesNotificationWhere(item, where))
              .length
          )
        ),
        findUnique: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(
            notifications.find((item) => item.id === where.id) ?? null
          )
        ),
        update: jest.fn(({ where, data }: any) => {
          const notification = notifications.find((item) => item.id === where.id)!;
          Object.assign(notification, data);
          return Promise.resolve(notification);
        }),
        updateMany: jest.fn(({ where, data }: any) => {
          const targets = notifications.filter((item) =>
            matchesNotificationWhere(item, where)
          );
          targets.forEach((item) => Object.assign(item, data));
          return Promise.resolve({ count: targets.length });
        }),
        create: jest.fn()
      },
      userNotificationPreference: {
        findUnique: jest.fn(({ where }: { where: { userId: bigint } }) =>
          Promise.resolve(
            preferences.find((item) => item.userId === where.userId) ?? null
          )
        ),
        upsert: jest.fn(({ where, create, update }: any) => {
          const preference = preferences.find(
            (item) => item.userId === where.userId
          );

          if (!preference) {
            const created = { ...create } as MockNotificationPreference;
            preferences.push(created);

            return Promise.resolve(created);
          } else {
            Object.assign(preference, update);
          }

          return Promise.resolve(preference);
        })
      }
    };
  }

  function createUser(
    id: bigint,
    username: string,
    roleCode: RoleCode,
    passwordHash: string
  ): MockUser {
    return {
      id,
      username,
      email: `${username}@facilityos.local`,
      passwordHash,
      fullName: username,
      phone: null,
      accountStatus: 'Active',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      role: {
        id,
        code: roleCode,
        name: roleCode
      }
    };
  }

  function createNotification(
    id: bigint,
    recipientUserId: bigint,
    isRead: boolean
  ): MockNotification {
    return {
      id,
      recipientUserId,
      requestId: 100n,
      notificationType: NOTIFICATION_TYPES.COMMENT_ADDED,
      title: 'New comment',
      message: 'A request has a new comment.',
      isRead,
      readAt: isRead ? new Date() : null,
      createdAt: new Date(Number(id) * 1000)
    };
  }

  async function loginAs(username: string) {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: username, password: demoPassword });

    return response.body.data.accessToken as string;
  }

  function findUser(where: Record<string, unknown>) {
    if ('id' in where) {
      return users.find((user) => user.id === where.id) ?? null;
    }

    if ('username' in where) {
      return users.find((user) => user.username === where.username) ?? null;
    }

    if ('email' in where) {
      return users.find((user) => user.email === where.email) ?? null;
    }

    return null;
  }

  function matchesNotificationWhere(
    item: MockNotification,
    where?: Record<string, unknown>
  ) {
    if (!where) {
      return true;
    }

    if ('recipientUserId' in where && item.recipientUserId !== where.recipientUserId) {
      return false;
    }

    if ('isRead' in where && item.isRead !== where.isRead) {
      return false;
    }

    return true;
  }
});
