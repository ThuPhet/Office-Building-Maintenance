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

type RoleCode = 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';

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
  phone?: string | null;
  avatarUrl?: string | null;
  accountStatus: string;
  createdAt: Date;
  role: MockRole;
  assignedRequests?: Array<{ assignedAt: Date; isActive: boolean }>;
}

const demoPassword = 'FacilityOS2026!';

describe('Manager settings (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let systemConfiguration: {
    id: number;
    defaultPriorityCode: string;
    technicianWorkloadLimit: number;
    createdAt: Date;
    updatedAt: Date;
  };
  let uiPreferences: Array<{
    id: bigint;
    userId: bigint;
    themeMode: string;
    language: string;
    timeZone: string;
    createdAt: Date;
    updatedAt: Date;
  }>;

  const roles: MockRole[] = [
    { id: 1n, code: 'EMPLOYEE', name: 'Employee' },
    { id: 2n, code: 'TECHNICIAN', name: 'Technician' },
    { id: 3n, code: 'MANAGER', name: 'Manager' }
  ];
  const statuses = [
    {
      id: 1n,
      code: 'Submitted',
      name: 'Submitted',
      isTerminal: false,
      displayOrder: 1
    }
  ];
  const priorities = [
    {
      id: 1n,
      code: 'MED',
      name: 'Medium',
      weight: 2,
      defaultSlaHours: 48,
      isActive: true,
      description: null
    },
    {
      id: 2n,
      code: 'HIGH',
      name: 'High',
      weight: 1,
      defaultSlaHours: 24,
      isActive: true,
      description: null
    }
  ];
  const categories = [
    {
      id: 1n,
      code: 'HVAC',
      name: 'HVAC',
      description: null,
      isActive: true
    }
  ];
  const locations = [
    {
      id: 1n,
      floorNo: 2,
      roomCode: 'HQ-201',
      roomName: 'Office',
      description: null,
      isActive: true
    }
  ];

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(demoPassword, 4);
    users = [
      createUser(1n, 'employee.demo', 'employee@facilityos.local', 'EMPLOYEE', passwordHash),
      createUser(2n, 'technician.demo', 'technician@facilityos.local', 'TECHNICIAN', passwordHash, {
        assignedRequests: [
          { assignedAt: new Date('2026-05-01T00:00:00.000Z'), isActive: true },
          { assignedAt: new Date('2026-05-01T00:01:00.000Z'), isActive: true },
          { assignedAt: new Date('2026-05-01T00:02:00.000Z'), isActive: true },
          { assignedAt: new Date('2026-05-01T00:03:00.000Z'), isActive: true }
        ]
      }),
      createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
    ];

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(PrismaService)
      .useValue(createPrismaMock())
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
    systemConfiguration = {
      id: 1,
      defaultPriorityCode: 'MED',
      technicianWorkloadLimit: 5,
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      updatedAt: new Date('2026-04-01T00:00:00.000Z')
    };
    uiPreferences = [];
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns settings with system configuration, appearance, and capability flags for managers', async () => {
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.systemConfiguration).toEqual({
      defaultPriorityCode: 'MED',
      technicianWorkloadLimit: 5,
      autoAssignmentMode: 'DISABLED'
    });
    expect(response.body.data.appearance).toEqual({
      themeMode: 'SYSTEM_LIGHT',
      language: 'en-US',
      timeZone: 'Asia/Saigon'
    });
    expect(response.body.data.capabilities).toEqual(
      expect.objectContaining({
        canExportSystemData: true,
        canBackupDatabase: false,
        canRestoreBackup: false,
        canUseAutoAssignmentRules: false
      })
    );
  });

  it('blocks non-manager access', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/settings')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it('updates system configuration and applies workload limit to technician banding', async () => {
    const token = await loginAs('manager.demo');

    const updateResponse = await request(app.getHttpServer())
      .patch('/api/v1/manager/settings/system-configuration')
      .set('Authorization', `Bearer ${token}`)
      .send({
        defaultPriorityCode: 'HIGH',
        technicianWorkloadLimit: 3
      });
    const techniciansResponse = await request(app.getHttpServer())
      .get('/api/v1/manager/technicians?workload=overloaded')
      .set('Authorization', `Bearer ${token}`);

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toEqual({
      defaultPriorityCode: 'HIGH',
      technicianWorkloadLimit: 3,
      autoAssignmentMode: 'DISABLED'
    });
    expect(techniciansResponse.status).toBe(200);
    expect(techniciansResponse.body.data.items).toEqual([
      expect.objectContaining({
        username: 'technician.demo',
        workloadBand: 'overloaded'
      })
    ]);
  });

  it('rejects unavailable default priority codes', async () => {
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch('/api/v1/manager/settings/system-configuration')
      .set('Authorization', `Bearer ${token}`)
      .send({
        defaultPriorityCode: 'UNKNOWN'
      });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual({
      field: 'defaultPriorityCode'
    });
  });

  it('persists appearance preferences for the current manager', async () => {
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .patch('/api/v1/manager/settings/appearance')
      .set('Authorization', `Bearer ${token}`)
      .send({
        language: 'vi-VN',
        timeZone: 'Asia/Saigon'
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      themeMode: 'SYSTEM_LIGHT',
      language: 'vi-VN',
      timeZone: 'Asia/Saigon'
    });
    expect(uiPreferences).toEqual([
      expect.objectContaining({
        userId: 3n,
        language: 'vi-VN'
      })
    ]);
  });

  it('exports request data as CSV', async () => {
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/settings/export')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.text).toContain('"ticketNo","title","status"');
    expect(response.text).toContain('REQ-2026-000001');
  });

  function createPrismaMock() {
    return {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        ),
        findMany: jest.fn(({ where }: { where?: Record<string, unknown> }) =>
          Promise.resolve(
            users
              .filter((user) => matchesUserWhere(user, where))
              .map((user) => ({
                ...user,
                assignedRequests: user.assignedRequests ?? []
              }))
          )
        )
      },
      role: {
        findMany: jest.fn(() => Promise.resolve(roles))
      },
      requestStatus: {
        findMany: jest.fn(() => Promise.resolve(statuses))
      },
      priorityLevel: {
        findMany: jest.fn(() => Promise.resolve(priorities)),
        findFirst: jest.fn(({ where }: { where: { code?: string } }) =>
          Promise.resolve(
            priorities.find(
              (priority) => priority.code === where.code && priority.isActive
            ) ?? null
          )
        )
      },
      requestCategory: {
        findMany: jest.fn(() => Promise.resolve(categories))
      },
      location: {
        findMany: jest.fn(() => Promise.resolve(locations))
      },
      systemConfiguration: {
        findUnique: jest.fn(() => Promise.resolve(systemConfiguration)),
        create: jest.fn(({ data }: { data: typeof systemConfiguration }) => {
          systemConfiguration = { ...systemConfiguration, ...data };

          return Promise.resolve(systemConfiguration);
        }),
        update: jest.fn(({ data }: { data: Partial<typeof systemConfiguration> }) => {
          systemConfiguration = {
            ...systemConfiguration,
            ...data,
            updatedAt: new Date('2026-05-03T00:00:00.000Z')
          };

          return Promise.resolve(systemConfiguration);
        })
      },
      userUiPreference: {
        findUnique: jest.fn(({ where }: { where: { userId: bigint } }) =>
          Promise.resolve(
            uiPreferences.find((item) => item.userId === where.userId) ?? null
          )
        ),
        upsert: jest.fn(({ where, create, update }: any) => {
          const existing = uiPreferences.find(
            (item) => item.userId === where.userId
          );

          if (!existing) {
            const created = {
              id: 1n,
              createdAt: new Date('2026-05-03T00:00:00.000Z'),
              updatedAt: new Date('2026-05-03T00:00:00.000Z'),
              ...create
            };
            uiPreferences.push(created);

            return Promise.resolve(created);
          }

          Object.assign(existing, update);

          return Promise.resolve(existing);
        })
      },
      maintenanceRequest: {
        findMany: jest.fn(() =>
          Promise.resolve([
            {
              id: 1n,
              ticketNo: 'REQ-2026-000001',
              title: 'Cooling issue',
              createdAt: new Date('2026-05-01T00:00:00.000Z'),
              dueAt: null,
              requester: {
                username: 'employee.demo',
                fullName: 'Employee Demo',
                email: 'employee@facilityos.local'
              },
              currentStatus: { name: 'Submitted' },
              location: locations[0],
              reportedCategory: categories[0],
              reportedPriority: priorities[0],
              category: null,
              priority: null,
              assignments: []
            }
          ])
        )
      }
    };
  }

  function createUser(
    id: bigint,
    username: string,
    email: string,
    roleCode: RoleCode,
    passwordHash: string,
    overrides: Partial<MockUser> = {}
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
      phone: null,
      avatarUrl: null,
      accountStatus: 'Active',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      role,
      ...overrides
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

  function matchesUserWhere(user: MockUser, where?: Record<string, unknown>) {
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
});
