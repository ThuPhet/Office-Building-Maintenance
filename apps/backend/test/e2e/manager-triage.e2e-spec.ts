import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { ERROR_CODES } from '../../src/common/constants/error-codes.constant';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { ResponseInterceptor } from '../../src/common/interceptors/response.interceptor';
import { createValidationPipe } from '../../src/common/pipes/validation.pipe';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { NOTIFICATION_TYPES } from '../../src/modules/notifications/notifications.constants';

type RoleCode = 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';
type StatusCode = 'Submitted' | 'InReview' | 'Rejected' | 'Resolved';

interface MockRole {
  id: bigint;
  code: RoleCode;
  name: string;
}

interface MockUser {
  id: bigint;
  roleId: bigint;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string;
  accountStatus: string;
  createdAt: Date;
  role: MockRole;
}

interface MockStatus {
  id: bigint;
  code: StatusCode;
  name: string;
}

interface MockReference {
  id: bigint;
  code: string;
  name: string;
  isActive: boolean;
}

interface MockLocation {
  id: bigint;
  floorNo: number;
  roomCode: string;
  roomName: string;
  isActive: boolean;
}

interface MockMaintenanceRequest {
  id: bigint;
  requesterId: bigint;
  locationId: bigint;
  reportedCategoryId?: bigint | null;
  reportedPriorityId?: bigint | null;
  categoryId?: bigint | null;
  priorityId?: bigint | null;
  currentStatusId: bigint;
  ticketNo: string;
  title: string;
  description?: string | null;
  dueAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MockStatusHistory {
  id: bigint;
  requestId: bigint;
  fromStatusId?: bigint | null;
  toStatusId: bigint;
  changedByUserId: bigint;
  note?: string | null;
  changedAt: Date;
}

const demoPassword = 'FacilityOS2026!';

describe('Manager queue, triage, and reject (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let maintenanceRequests: MockMaintenanceRequest[];
  let statusHistory: MockStatusHistory[];
  let notifications: unknown[];
  let nextRequestId: bigint;
  let nextHistoryId: bigint;
  let prismaMock: Record<string, any>;

  const roles: MockRole[] = [
    { id: 1n, code: 'EMPLOYEE', name: 'Employee' },
    { id: 2n, code: 'TECHNICIAN', name: 'Technician' },
    { id: 3n, code: 'MANAGER', name: 'Manager' }
  ];
  const statuses: MockStatus[] = [
    { id: 1n, code: 'Submitted', name: 'Submitted' },
    { id: 2n, code: 'InReview', name: 'In Review' },
    { id: 3n, code: 'Rejected', name: 'Rejected' },
    { id: 4n, code: 'Resolved', name: 'Resolved' }
  ];
  const locations: MockLocation[] = [
    {
      id: 1n,
      floorNo: 3,
      roomCode: 'HQ-302',
      roomName: 'Conference Alpha',
      isActive: true
    }
  ];
  const categories: MockReference[] = [
    { id: 1n, code: 'IT', name: 'IT Support', isActive: true },
    { id: 2n, code: 'HVAC', name: 'HVAC', isActive: true }
  ];
  const priorities: MockReference[] = [
    { id: 1n, code: 'MED', name: 'Medium', isActive: true },
    { id: 2n, code: 'HIGH', name: 'High', isActive: true }
  ];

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

  beforeEach(async () => {
    const passwordHash = await bcrypt.hash(demoPassword, 4);
    users = [
      createUser(1n, 'employee.demo', 'employee@facilityos.local', 'EMPLOYEE', passwordHash),
      createUser(2n, 'technician.demo', 'technician@facilityos.local', 'TECHNICIAN', passwordHash),
      createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
    ];
    maintenanceRequests = [];
    statusHistory = [];
    notifications = [];
    nextRequestId = 100n;
    nextHistoryId = 500n;
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists Submitted requests by default for manager queue', async () => {
    seedRequest({ statusCode: 'Submitted', ticketNo: 'REQ-2026-000001' });
    seedRequest({ statusCode: 'InReview', ticketNo: 'REQ-2026-000002' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/queue')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).toEqual(
      expect.objectContaining({
        ticketNo: 'REQ-2026-000001',
        status: 'Submitted',
        requester: expect.objectContaining({ fullName: 'Employee Demo' })
      })
    );
  });

  it('filters manager queue by status, search, and priority', async () => {
    seedRequest({
      statusCode: 'InReview',
      ticketNo: 'REQ-2026-000010',
      title: 'Conference room projector flickers',
      priorityId: 2n
    });
    seedRequest({
      statusCode: 'InReview',
      ticketNo: 'REQ-2026-000011',
      title: 'Pantry sink drains slowly',
      priorityId: 1n
    });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/queue?status=InReview&search=projector&priorityId=2')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].ticketNo).toBe('REQ-2026-000010');
  });

  it('returns manager detail with server-side triage and reject permissions', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get(`/api/v1/manager/requests/${seeded.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.permissions).toEqual({
      canTriage: true,
      canReject: true,
      canAssign: false,
      canReassign: false,
      canClose: false,
      canReopen: false
    });
    expect(response.body.data.statusHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          toStatus: 'Submitted'
        })
      ])
    );
  });

  it('triages a Submitted request and writes history in the same action', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const token = await loginAs('manager.demo');
    const dueAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/triage`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: 2,
        priorityId: 2,
        dueAt,
        note: 'Sent to facility team'
      });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('InReview'));
    expect(seeded.categoryId).toBe(2n);
    expect(seeded.priorityId).toBe(2n);
    expect(statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        requestId: seeded.id,
        fromStatusId: statusId('Submitted'),
        toStatusId: statusId('InReview'),
        changedByUserId: 3n,
        note: 'Sent to facility team'
      })
    );
    expect(response.body.data.permissions.canTriage).toBe(false);
  });

  it('rejects triage when due date is in the past', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/triage`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: 2,
        priorityId: 2,
        dueAt: new Date(Date.now() - 60 * 1000).toISOString()
      });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('dueAt');
    expect(seeded.currentStatusId).toBe(statusId('Submitted'));
  });

  it('rejects triage from non-Submitted state with REQUEST_NOT_TRIAGABLE', async () => {
    const seeded = seedRequest({ statusCode: 'InReview' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/triage`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        categoryId: 2,
        priorityId: 2,
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.REQUEST_NOT_TRIAGABLE);
  });

  it('rejects Submitted request, writes reason history, and notifies requester', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/reject`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Duplicate of REQ-2026-000003' });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('Rejected'));
    expect(statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        fromStatusId: statusId('Submitted'),
        toStatusId: statusId('Rejected'),
        changedByUserId: 3n,
        note: 'Duplicate of REQ-2026-000003'
      })
    );
    expect(notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: 1n,
          notificationType: NOTIFICATION_TYPES.REQUEST_REJECTED
        })
      ])
    );
  });

  it('rejects invalid reject reason after trim', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/reject`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: '     ' });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('reason');
    expect(seeded.currentStatusId).toBe(statusId('Submitted'));
  });

  it('rejects reject action from invalid state with REQUEST_NOT_REJECTABLE', async () => {
    const seeded = seedRequest({ statusCode: 'Resolved' });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/reject`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Already resolved and ready for verification' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.REQUEST_NOT_REJECTABLE);
    expect(seeded.currentStatusId).toBe(statusId('Resolved'));
  });

  it('blocks employee and technician access to manager endpoints', async () => {
    const seeded = seedRequest({ statusCode: 'Submitted' });
    const employeeToken = await loginAs('employee.demo');
    const technicianToken = await loginAs('technician.demo');

    const employeeQueue = await request(app.getHttpServer())
      .get('/api/v1/manager/queue')
      .set('Authorization', `Bearer ${employeeToken}`);
    const technicianTriage = await request(app.getHttpServer())
      .patch(`/api/v1/manager/requests/${seeded.id}/triage`)
      .set('Authorization', `Bearer ${technicianToken}`)
      .send({
        categoryId: 2,
        priorityId: 2,
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });

    expect(employeeQueue.status).toBe(403);
    expect(technicianTriage.status).toBe(403);
  });

  function createPrismaMock() {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        )
      },
      requestStatus: {
        findUnique: jest.fn(({ where }: { where: { code: StatusCode } }) =>
          Promise.resolve(statuses.find((status) => status.code === where.code) ?? null)
        )
      },
      requestCategory: {
        findFirst: jest.fn(({ where }: { where: { id: bigint; isActive?: boolean } }) =>
          Promise.resolve(
            categories.find(
              (item) =>
                item.id === where.id &&
                (where.isActive === undefined || item.isActive === where.isActive)
            ) ?? null
          )
        )
      },
      priorityLevel: {
        findFirst: jest.fn(({ where }: { where: { id: bigint; isActive?: boolean } }) =>
          Promise.resolve(
            priorities.find(
              (item) =>
                item.id === where.id &&
                (where.isActive === undefined || item.isActive === where.isActive)
            ) ?? null
          )
        )
      },
      maintenanceRequest: {
        findMany: jest.fn(
          ({
            skip = 0,
            take = 20,
            where
          }: {
            skip?: number;
            take?: number;
            where: Record<string, unknown>;
          }) =>
            Promise.resolve(
              maintenanceRequests
                .filter((item) => matchesRequestWhere(item, where))
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                .slice(skip, skip + take)
                .map(withRequestDetail)
            )
        ),
        count: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(
            maintenanceRequests.filter((item) => matchesRequestWhere(item, where))
              .length
          )
        ),
        findFirst: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(
            withRequestDetail(
              maintenanceRequests.find((item) => matchesRequestWhere(item, where)) ??
                null
            )
          )
        ),
        findUnique: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(
            withCurrentStatus(
              maintenanceRequests.find((item) => item.id === where.id) ?? null
            )
          )
        ),
        updateMany: jest.fn(
          ({
            where,
            data
          }: {
            where: { id: bigint; currentStatusId: bigint };
            data: Partial<MockMaintenanceRequest>;
          }) => {
            const target = maintenanceRequests.find(
              (item) =>
                item.id === where.id && item.currentStatusId === where.currentStatusId
            );

            if (!target) {
              return Promise.resolve({ count: 0 });
            }

            Object.assign(target, data, { updatedAt: new Date() });

            return Promise.resolve({ count: 1 });
          }
        )
      },
      statusHistory: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const created: MockStatusHistory = {
            id: nextHistoryId++,
            requestId: data.requestId as bigint,
            fromStatusId: (data.fromStatusId as bigint | null | undefined) ?? null,
            toStatusId: data.toStatusId as bigint,
            changedByUserId: data.changedByUserId as bigint,
            note: (data.note as string | null | undefined) ?? null,
            changedAt: new Date()
          };
          statusHistory.push(created);

          return Promise.resolve(created);
        })
      },
      notification: {
        create: jest.fn(({ data }: { data: unknown }) => {
          notifications.push(data);
          return Promise.resolve(data);
        })
      },
      $transaction: jest.fn((callback: (client: unknown) => unknown) =>
        callback(mock)
      )
    };

    return mock;
  }

  function createUser(
    id: bigint,
    username: string,
    email: string,
    roleCode: RoleCode,
    passwordHash: string
  ): MockUser {
    const role = roles.find((item) => item.code === roleCode);

    if (!role) {
      throw new Error(`Missing role ${roleCode}`);
    }

    return {
      id,
      roleId: role.id,
      username,
      email,
      passwordHash,
      fullName: `${role.name} Demo`,
      accountStatus: 'Active',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      role
    };
  }

  function seedRequest({
    requesterId = 1n,
    statusCode,
    ticketNo = 'REQ-2026-000001',
    title = 'AC broken',
    categoryId = null,
    priorityId = null
  }: {
    requesterId?: bigint;
    statusCode: StatusCode;
    ticketNo?: string;
    title?: string;
    categoryId?: bigint | null;
    priorityId?: bigint | null;
  }) {
    const now = new Date();
    const created: MockMaintenanceRequest = {
      id: nextRequestId++,
      requesterId,
      locationId: 1n,
      reportedCategoryId: 1n,
      reportedPriorityId: 1n,
      categoryId,
      priorityId,
      currentStatusId: statusId(statusCode),
      ticketNo,
      title,
      description: 'Air conditioner stopped working this morning.',
      dueAt: null,
      createdAt: now,
      updatedAt: now
    };
    maintenanceRequests.push(created);
    statusHistory.push({
      id: nextHistoryId++,
      requestId: created.id,
      fromStatusId: null,
      toStatusId: statusId('Submitted'),
      changedByUserId: requesterId,
      note: 'Request submitted',
      changedAt: now
    });

    return created;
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

  function matchesRequestWhere(
    item: MockMaintenanceRequest,
    where: Record<string, unknown>
  ): boolean {
    if (!where) {
      return true;
    }

    if (where.AND) {
      return (where.AND as Record<string, unknown>[]).every((condition) =>
        matchesRequestWhere(item, condition)
      );
    }

    if (where.OR) {
      return (where.OR as Record<string, unknown>[]).some((condition) =>
        matchesRequestWhere(item, condition)
      );
    }

    if ('id' in where && item.id !== where.id) {
      return false;
    }

    if ('reportedPriorityId' in where && item.reportedPriorityId !== where.reportedPriorityId) {
      return false;
    }

    if ('priorityId' in where && item.priorityId !== where.priorityId) {
      return false;
    }

    if (
      'currentStatus' in where &&
      typeof where.currentStatus === 'object' &&
      where.currentStatus !== null &&
      'code' in where.currentStatus
    ) {
      if (statusById(item.currentStatusId)?.code !== where.currentStatus.code) {
        return false;
      }
    }

    if ('ticketNo' in where && !matchesContains(item.ticketNo, where.ticketNo)) {
      return false;
    }

    if ('title' in where && !matchesContains(item.title, where.title)) {
      return false;
    }

    if (
      'requester' in where &&
      typeof where.requester === 'object' &&
      where.requester !== null &&
      'fullName' in where.requester
    ) {
      const requester = users.find((user) => user.id === item.requesterId);

      if (!requester || !matchesContains(requester.fullName, where.requester.fullName)) {
        return false;
      }
    }

    return true;
  }

  function matchesContains(value: string, condition: unknown) {
    return (
      typeof condition === 'object' &&
      condition !== null &&
      'contains' in condition &&
      value.toLowerCase().includes(String(condition.contains).toLowerCase())
    );
  }

  function withCurrentStatus(item: MockMaintenanceRequest | null) {
    if (!item) {
      return null;
    }

    return {
      ...item,
      currentStatus: statusById(item.currentStatusId)
    };
  }

  function withRequestDetail(item: MockMaintenanceRequest | null) {
    if (!item) {
      return null;
    }

    const requester = users.find((user) => user.id === item.requesterId)!;

    return {
      ...withCurrentStatus(item),
      requester: {
        id: requester.id,
        username: requester.username,
        fullName: requester.fullName
      },
      location: locations[0],
      reportedCategory: categories.find(
        (category) => category.id === item.reportedCategoryId
      ),
      reportedPriority: priorities.find(
        (priority) => priority.id === item.reportedPriorityId
      ),
      category:
        categories.find((category) => category.id === item.categoryId) ?? null,
      priority:
        priorities.find((priority) => priority.id === item.priorityId) ?? null,
      attachments: [],
      workStatusHistory: statusHistory
        .filter((history) => history.requestId === item.id)
        .sort((a, b) => a.changedAt.getTime() - b.changedAt.getTime())
        .map((history) => ({
          ...history,
          fromStatus: history.fromStatusId ? statusById(history.fromStatusId) : null,
          toStatus: statusById(history.toStatusId)!,
          changedByUser: users.find((user) => user.id === history.changedByUserId)!
        })),
      assignments: [],
      _count: { attachments: 0 }
    };
  }

  function statusId(code: StatusCode) {
    return statuses.find((status) => status.code === code)!.id;
  }

  function statusById(id: bigint) {
    return statuses.find((status) => status.id === id);
  }
});
