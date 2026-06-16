import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import request from 'supertest';

import { AppModule } from '../../src/app.module';
import { REGISTRATION_REQUEST_STATUS } from '../../src/common/constants/registration.constants';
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
  accountStatus: string;
  createdAt: Date;
  role: MockRole;
}

interface MockRegistrationRequest {
  id: bigint;
  fullName: string;
  username: string;
  email: string;
  phone?: string | null;
  department?: string | null;
  requestedRoleCode: 'EMPLOYEE' | 'TECHNICIAN';
  passwordHash: string;
  status: string;
  rejectionReason?: string | null;
  reviewedByUserId?: bigint | null;
  reviewedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  reviewedBy?: Pick<MockUser, 'id' | 'username' | 'fullName'> | null;
}

const demoPassword = 'FacilityOS2026!';
const requestPassword = 'StrongPassword123!';

describe('Registration requests (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let registrationRequests: MockRegistrationRequest[];
  let notifications: unknown[];
  let nextUserId: bigint;
  let nextRequestId: bigint;
  let prismaMock: Record<string, any>;

  const roles: MockRole[] = [
    { id: 1n, code: 'EMPLOYEE', name: 'Employee' },
    { id: 2n, code: 'TECHNICIAN', name: 'Technician' },
    { id: 3n, code: 'MANAGER', name: 'Manager' }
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
    nextUserId = 10n;
    nextRequestId = 100n;
    notifications = [];
    users = [
      createUser(1n, 'employee.demo', 'employee@facilityos.local', 'EMPLOYEE', passwordHash),
      createUser(2n, 'technician.demo', 'technician@facilityos.local', 'TECHNICIAN', passwordHash),
      createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
    ];
    registrationRequests = [];
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a public register request and stores only a hash', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register-request')
      .send(validRegisterPayload());

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        status: REGISTRATION_REQUEST_STATUS.PendingApproval,
        createdAt: expect.any(String)
      })
    );

    const stored = registrationRequests[0];
    expect(stored.passwordHash).not.toBe(requestPassword);
    await expect(bcrypt.compare(requestPassword, stored.passwordHash)).resolves.toBe(
      true
    );
    expect(notifications).toHaveLength(1);
  });

  it('rejects public registration for MANAGER role with 422', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register-request')
      .send({
        ...validRegisterPayload(),
        requestedRole: 'MANAGER'
      });

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual({ field: 'requestedRole' });
  });

  it('returns 409 and field details for duplicate username in users', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register-request')
      .send({
        ...validRegisterPayload(),
        username: 'employee.demo'
      });

    expect(response.status).toBe(409);
    expect(response.body.error.details).toEqual({ field: 'username' });
  });

  it('returns 409 for duplicate pending registration request', async () => {
    registrationRequests.push(
      createRegistrationRequest({
        username: 'pending.employee',
        email: 'pending.employee@facilityos.local',
        status: REGISTRATION_REQUEST_STATUS.PendingApproval
      })
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register-request')
      .send({
        ...validRegisterPayload(),
        username: 'pending.employee'
      });

    expect(response.status).toBe(409);
    expect(response.body.error.details).toEqual({ field: 'username' });
  });

  it('allows resubmit after a rejected request', async () => {
    registrationRequests.push(
      createRegistrationRequest({
        username: 'resubmit.employee',
        email: 'resubmit.employee@facilityos.local',
        status: REGISTRATION_REQUEST_STATUS.Rejected,
        rejectionReason: 'Demo rejection reason'
      })
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register-request')
      .send({
        ...validRegisterPayload(),
        username: 'resubmit.employee',
        email: 'resubmit.employee@facilityos.local'
      });

    expect(response.status).toBe(201);
  });

  it('requires authentication for manager list', async () => {
    const response = await request(app.getHttpServer()).get(
      '/api/v1/manager/registration-requests'
    );

    expect(response.status).toBe(401);
  });

  it('rejects employee access to manager list', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/registration-requests')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it('allows manager to list pending requests', async () => {
    registrationRequests.push(
      createRegistrationRequest({
        username: 'pending.employee',
        email: 'pending.employee@facilityos.local',
        status: REGISTRATION_REQUEST_STATUS.PendingApproval
      })
    );
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/manager/registration-requests?status=PendingApproval')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).not.toHaveProperty('passwordHash');
  });

  it('approves a pending request and the new user can log in', async () => {
    const passwordHash = await bcrypt.hash(requestPassword, 4);
    const pending = createRegistrationRequest({
      username: 'new.employee',
      email: 'new.employee@facilityos.local',
      passwordHash,
      status: REGISTRATION_REQUEST_STATUS.PendingApproval
    });
    registrationRequests.push(pending);
    const token = await loginAs('manager.demo');

    const approveResponse = await request(app.getHttpServer())
      .post(`/api/v1/manager/registration-requests/${pending.id}/approve`)
      .set('Authorization', `Bearer ${token}`);

    expect(approveResponse.status).toBe(200);
    expect(approveResponse.body.data.user).toEqual(
      expect.objectContaining({
        username: 'new.employee',
        role: 'EMPLOYEE'
      })
    );
    expect(pending.status).toBe(REGISTRATION_REQUEST_STATUS.Approved);
    expect(users.some((user) => user.username === 'new.employee')).toBe(true);

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'new.employee', password: requestPassword });

    expect(loginResponse.status).toBe(200);
  });

  it('keeps request pending when approve finds a duplicate user', async () => {
    const pending = createRegistrationRequest({
      username: 'employee.demo',
      email: 'duplicate@facilityos.local',
      status: REGISTRATION_REQUEST_STATUS.PendingApproval
    });
    registrationRequests.push(pending);
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/manager/registration-requests/${pending.id}/approve`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(pending.status).toBe(REGISTRATION_REQUEST_STATUS.PendingApproval);
  });

  it('requires reject reason and rejects pending requests', async () => {
    const pending = createRegistrationRequest({
      username: 'reject.employee',
      email: 'reject.employee@facilityos.local',
      status: REGISTRATION_REQUEST_STATUS.PendingApproval
    });
    registrationRequests.push(pending);
    const token = await loginAs('manager.demo');

    const missingReason = await request(app.getHttpServer())
      .post(`/api/v1/manager/registration-requests/${pending.id}/reject`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(missingReason.status).toBe(400);

    const rejected = await request(app.getHttpServer())
      .post(`/api/v1/manager/registration-requests/${pending.id}/reject`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Not part of the facility team.' });

    expect(rejected.status).toBe(200);
    expect(pending.status).toBe(REGISTRATION_REQUEST_STATUS.Rejected);
    expect(pending.rejectionReason).toBe('Not part of the facility team.');
  });

  function createPrismaMock() {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        ),
        findFirst: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(users.find((user) => matchesUserWhere(user, where)) ?? null)
        ),
        findMany: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(users.filter((user) => matchesUserWhere(user, where)))
        ),
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          if (
            users.some(
              (user) =>
                user.username === data.username || user.email === data.email
            )
          ) {
            throw Object.assign(new Error('Unique constraint failed'), {
              code: 'P2002',
              meta: { target: ['username'] }
            });
          }

          const role = roles.find((item) => item.id === data.roleId);
          if (!role) {
            throw new Error('Missing role');
          }

          const user: MockUser = {
            id: nextUserId++,
            roleId: role.id,
            username: String(data.username),
            email: String(data.email),
            passwordHash: String(data.passwordHash),
            fullName: String(data.fullName),
            phone: (data.phone as string | null | undefined) ?? null,
            accountStatus: String(data.accountStatus),
            createdAt: new Date('2026-04-01T00:00:00.000Z'),
            role
          };
          users.push(user);

          return Promise.resolve(user);
        })
      },
      role: {
        findUnique: jest.fn(({ where }: { where: { code: RoleCode } }) =>
          Promise.resolve(roles.find((role) => role.code === where.code) ?? null)
        )
      },
      registrationRequest: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const now = new Date();
          const created: MockRegistrationRequest = {
            id: nextRequestId++,
            fullName: String(data.fullName),
            username: String(data.username),
            email: String(data.email),
            phone: (data.phone as string | null | undefined) ?? null,
            department: (data.department as string | null | undefined) ?? null,
            requestedRoleCode: data.requestedRoleCode as 'EMPLOYEE',
            passwordHash: String(data.passwordHash),
            status: String(data.status),
            rejectionReason: null,
            reviewedByUserId: null,
            reviewedAt: null,
            createdAt: now,
            updatedAt: now
          };
          registrationRequests.push(created);

          return Promise.resolve(created);
        }),
        findFirst: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(
            registrationRequests.find((item) =>
              matchesRegistrationWhere(item, where)
            ) ?? null
          )
        ),
        findMany: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(
            registrationRequests.filter((item) =>
              matchesRegistrationWhere(item, where)
            )
          )
        ),
        count: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(
            registrationRequests.filter((item) =>
              matchesRegistrationWhere(item, where)
            ).length
          )
        ),
        findUnique: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(
            withReviewer(
              registrationRequests.find((item) => item.id === where.id) ?? null
            )
          )
        ),
        updateMany: jest.fn(
          ({
            where,
            data
          }: {
            where: { id: bigint; status?: string };
            data: Partial<MockRegistrationRequest>;
          }) => {
            const target = registrationRequests.find(
              (item) =>
                item.id === where.id &&
                (!where.status || item.status === where.status)
            );

            if (!target) {
              return Promise.resolve({ count: 0 });
            }

            Object.assign(target, data, { updatedAt: new Date() });

            return Promise.resolve({ count: 1 });
          }
        )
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
      phone: null,
      accountStatus: 'Active',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      role
    };
  }

  function createRegistrationRequest(
    overrides: Partial<MockRegistrationRequest>
  ): MockRegistrationRequest {
    const now = new Date();

    return {
      id: nextRequestId++,
      fullName: 'Pending Employee',
      username: 'pending.employee',
      email: 'pending.employee@facilityos.local',
      phone: null,
      department: 'Finance',
      requestedRoleCode: 'EMPLOYEE',
      passwordHash: overrides.passwordHash ?? 'hashed-password',
      status: REGISTRATION_REQUEST_STATUS.PendingApproval,
      rejectionReason: null,
      reviewedByUserId: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
      ...overrides
    };
  }

  function validRegisterPayload() {
    return {
      fullName: 'New Employee',
      username: 'new.employee',
      email: 'new.employee@facilityos.local',
      password: requestPassword,
      phone: '0901234567',
      department: 'Finance',
      requestedRole: 'EMPLOYEE'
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

  function matchesUserWhere(
    user: MockUser,
    where: Record<string, unknown>
  ): boolean {
    if (!where) {
      return true;
    }

    if (where.OR) {
      return (where.OR as Record<string, unknown>[]).some((condition) =>
        matchesUserWhere(user, condition)
      );
    }

    if ('username' in where && user.username !== where.username) {
      return false;
    }

    if ('email' in where && user.email !== where.email) {
      return false;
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

  function matchesRegistrationWhere(
    item: MockRegistrationRequest,
    where: Record<string, unknown>
  ): boolean {
    if (!where) {
      return true;
    }

    if ('status' in where) {
      if (
        typeof where.status === 'object' &&
        where.status !== null &&
        'not' in where.status
      ) {
        if (item.status === where.status.not) {
          return false;
        }
      } else if (item.status !== where.status) {
        return false;
      }
    }

    if (
      'username' in where &&
      !matchesStringCondition(item.username, where.username)
    ) {
      return false;
    }

    if (where.OR) {
      return (where.OR as Record<string, unknown>[]).some((condition) =>
        matchesRegistrationWhere(item, condition)
      );
    }

    if (
      'email' in where &&
      !matchesStringCondition(item.email, where.email)
    ) {
      return false;
    }

    if (
      'fullName' in where &&
      !matchesStringCondition(item.fullName, where.fullName)
    ) {
      return false;
    }

    return true;
  }

  function matchesStringCondition(value: string, condition: unknown) {
    if (typeof condition === 'string') {
      return value === condition;
    }

    return (
      typeof condition === 'object' &&
      condition !== null &&
      'contains' in condition &&
      value.toLowerCase().includes(String(condition.contains).toLowerCase())
    );
  }

  function withReviewer(item: MockRegistrationRequest | null) {
    if (!item) {
      return null;
    }

    const reviewer = item.reviewedByUserId
      ? users.find((user) => user.id === item.reviewedByUserId)
      : null;

    return {
      ...item,
      reviewedBy: reviewer
        ? {
            id: reviewer.id,
            username: reviewer.username,
            fullName: reviewer.fullName
          }
        : null
    };
  }
});
