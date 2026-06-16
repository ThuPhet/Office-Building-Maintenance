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
import { STORAGE_ADAPTER } from '../../src/common/storage/storage.constants';

type RoleCode = 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';
type StatusCode = 'Submitted' | 'InReview';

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

interface MockLocation {
  id: bigint;
  floorNo: number;
  roomCode: string;
  roomName: string;
  isActive: boolean;
}

interface MockReference {
  id: bigint;
  code: string;
  name: string;
  isActive: boolean;
}

interface MockMaintenanceRequest {
  id: bigint;
  requesterId: bigint;
  locationId: bigint;
  reportedCategoryId?: bigint | null;
  reportedPriorityId?: bigint | null;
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

describe('Employee requests (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let maintenanceRequests: MockMaintenanceRequest[];
  let statusHistory: MockStatusHistory[];
  let notifications: unknown[];
  let sequenceValue: bigint;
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
    { id: 2n, code: 'InReview', name: 'In Review' }
  ];
  const locations: MockLocation[] = [
    {
      id: 1n,
      floorNo: 2,
      roomCode: 'HQ-215',
      roomName: 'Open Workspace',
      isActive: true
    }
  ];
  const categories: MockReference[] = [
    { id: 1n, code: 'IT', name: 'IT Support', isActive: true }
  ];
  const priorities: MockReference[] = [
    { id: 1n, code: 'MED', name: 'Medium', isActive: true }
  ];

  beforeAll(async () => {
    prismaMock = createPrismaMock();

    const storageMock = {
      save: jest.fn(),
      remove: jest.fn()
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(STORAGE_ADAPTER)
      .useValue(storageMock)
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
      createUser(2n, 'employee.two', 'employee.two@facilityos.local', 'EMPLOYEE', passwordHash),
      createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
    ];
    maintenanceRequests = [];
    statusHistory = [];
    notifications = [];
    sequenceValue = 0n;
    nextRequestId = 100n;
    nextHistoryId = 500n;
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a Submitted request from the authenticated employee', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          reportedCategoryId: 1,
          reportedPriorityId: 1,
          title: 'Laptop charger broken',
          description: 'Shared charger no longer powers laptops.'
        })
      );

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        ticketNo: expect.stringMatching(/^REQ-\d{4}-000001$/),
        status: 'Submitted'
      })
    );
    expect(maintenanceRequests[0].requesterId).toBe(1n);
    expect(statusHistory).toHaveLength(1);
    expect(statusHistory[0]).toEqual(
      expect.objectContaining({
        fromStatusId: null,
        toStatusId: 1n,
        changedByUserId: 1n
      })
    );
    expect(notifications).toHaveLength(1);
  });

  it('applies the configured default priority when the request omits priority', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          reportedCategoryId: 1,
          title: 'Default priority request'
        })
      );

    expect(response.status).toBe(201);
    expect(maintenanceRequests[0].reportedPriorityId).toBe(1n);
  });


  it('rejects missing title payload validation', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field('payload', JSON.stringify({ locationId: 1 }));

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('payload.title');
    expect(maintenanceRequests).toHaveLength(0);
  });

  it('blocks non-employee create access', async () => {
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({ locationId: 1, title: 'Manager submit attempt' })
      );

    expect(response.status).toBe(403);
  });

  it('lists only the current employee requests and filters by status', async () => {
    seedRequest({
      requesterId: 1n,
      statusId: 1n,
      ticketNo: 'REQ-2026-000010',
      title: 'Employee one submitted'
    });
    seedRequest({
      requesterId: 1n,
      statusId: 2n,
      ticketNo: 'REQ-2026-000011',
      title: 'Employee one in review'
    });
    seedRequest({
      requesterId: 2n,
      statusId: 1n,
      ticketNo: 'REQ-2026-000012',
      title: 'Employee two submitted'
    });
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/employee/requests?status=Submitted')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].ticketNo).toBe('REQ-2026-000010');
  });

  it('returns 404 for another employee request detail', async () => {
    const otherRequest = seedRequest({
      requesterId: 2n,
      statusId: 1n,
      ticketNo: 'REQ-2026-000012',
      title: 'Employee two submitted'
    });
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get(`/api/v1/employee/requests/${otherRequest.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });

  function createPrismaMock() {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        ),
        findMany: jest.fn(({ where }: { where?: Record<string, unknown> }) =>
          Promise.resolve(users.filter((user) => matchesUserWhere(user, where)))
        )
      },
      requestStatus: {
        findUnique: jest.fn(({ where }: { where: { code: StatusCode } }) =>
          Promise.resolve(statuses.find((status) => status.code === where.code) ?? null)
        )
      },
      location: {
        findFirst: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(locations.find((item) => item.id === where.id) ?? null)
        )
      },
      requestCategory: {
        findFirst: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(categories.find((item) => item.id === where.id) ?? null)
        )
      },
      priorityLevel: {
        findFirst: jest.fn(({ where }: { where: { id?: bigint; code?: string } }) =>
          Promise.resolve(
            priorities.find((item) =>
              where.id !== undefined
                ? item.id === where.id
                : item.code === where.code && item.isActive
            ) ?? null
          )
        )
      },
      systemConfiguration: {
        findUnique: jest.fn(() =>
          Promise.resolve({
            id: 1,
            defaultPriorityCode: 'MED',
            technicianWorkloadLimit: 5,
            createdAt: new Date('2026-04-01T00:00:00.000Z'),
            updatedAt: new Date('2026-04-01T00:00:00.000Z')
          })
        )
      },
      appSequence: {
        upsert: jest.fn(() => {
          sequenceValue += 1n;
          return Promise.resolve({
            name: 'ticket_no_2026',
            value: sequenceValue
          });
        })
      },
      maintenanceRequest: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve(
            seedRequest({
              requesterId: data.requesterId as bigint,
              statusId: data.currentStatusId as bigint,
              ticketNo: String(data.ticketNo),
              title: String(data.title),
              description: data.description as string | null | undefined,
              reportedPriorityId:
                (data.reportedPriorityId as bigint | null | undefined) ?? null
            })
          )
        ),
        findMany: jest.fn(
          ({
            skip = 0,
            take = 10,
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
                .map(withRequestRelations)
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
      requestAttachment: {
        create: jest.fn(),
        findFirst: jest.fn()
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
    requesterId,
    statusId,
    ticketNo,
    title,
    description = null,
    reportedPriorityId = 1n
  }: {
    requesterId: bigint;
    statusId: bigint;
    ticketNo: string;
    title: string;
    description?: string | null;
    reportedPriorityId?: bigint | null;
  }) {
    const now = new Date();
    const created: MockMaintenanceRequest = {
      id: nextRequestId++,
      requesterId,
      locationId: 1n,
      reportedCategoryId: 1n,
      reportedPriorityId,
      currentStatusId: statusId,
      ticketNo,
      title,
      description,
      dueAt: null,
      createdAt: now,
      updatedAt: now
    };
    maintenanceRequests.push(created);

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

  function matchesUserWhere(
    user: MockUser,
    where?: Record<string, unknown>
  ) {
    if (!where) {
      return true;
    }

    if ('accountStatus' in where && user.accountStatus !== where.accountStatus) {
      return false;
    }

    if (
      'role' in where &&
      typeof where.role === 'object' &&
      where.role !== null &&
      'code' in where.role &&
      user.role.code !== where.role.code
    ) {
      return false;
    }

    return true;
  }

  function matchesRequestWhere(
    item: MockMaintenanceRequest,
    where: Record<string, unknown>
  ) {
    if ('id' in where && item.id !== where.id) {
      return false;
    }

    if ('requesterId' in where && item.requesterId !== where.requesterId) {
      return false;
    }

    if (
      'currentStatus' in where &&
      typeof where.currentStatus === 'object' &&
      where.currentStatus !== null &&
      'code' in where.currentStatus
    ) {
      const status = statuses.find((entry) => entry.id === item.currentStatusId);

      if (status?.code !== where.currentStatus.code) {
        return false;
      }
    }

    return true;
  }

  function withRequestRelations(item: MockMaintenanceRequest) {
    return {
      ...item,
      currentStatus: statuses.find((status) => status.id === item.currentStatusId),
      location: locations[0],
      reportedCategory: categories[0],
      reportedPriority: priorities[0],
      _count: { attachments: 0 }
    };
  }

  function withRequestDetail(item: MockMaintenanceRequest | null) {
    if (!item) {
      return null;
    }

    const requester = users.find((user) => user.id === item.requesterId)!;

    return {
      ...withRequestRelations(item),
      requester: {
        id: requester.id,
        username: requester.username,
        fullName: requester.fullName
      },
      attachments: [],
      workStatusHistory: statusHistory
        .filter((history) => history.requestId === item.id)
        .map((history) => ({
          ...history,
          fromStatus:
            statuses.find((status) => status.id === history.fromStatusId) ?? null,
          toStatus: statuses.find((status) => status.id === history.toStatusId)!,
          changedByUser: users.find((user) => user.id === history.changedByUserId)!
        }))
    };
  }
});
