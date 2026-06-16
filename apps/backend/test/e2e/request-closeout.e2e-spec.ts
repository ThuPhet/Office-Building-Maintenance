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
type StatusCode =
  | 'Submitted'
  | 'InReview'
  | 'Assigned'
  | 'InProgress'
  | 'OnHold'
  | 'Resolved'
  | 'Closed'
  | 'Rejected';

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

interface MockMaintenanceRequest {
  id: bigint;
  requesterId: bigint;
  locationId: bigint;
  reportedCategoryId: bigint;
  reportedPriorityId: bigint;
  categoryId: bigint;
  priorityId: bigint;
  currentStatusId: bigint;
  ticketNo: string;
  title: string;
  description: string;
  dueAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface MockAssignment {
  id: bigint;
  requestId: bigint;
  technicianId: bigint;
  assignedByUserId: bigint;
  unassignedByUserId?: bigint | null;
  assignedAt: Date;
  assignmentNote?: string | null;
  isActive: boolean;
  unassignedAt?: Date | null;
  unassignmentReason?: string | null;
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

interface MockState {
  users: MockUser[];
  requests: MockMaintenanceRequest[];
  assignments: MockAssignment[];
  statusHistory: MockStatusHistory[];
  notifications: unknown[];
  nextRequestId: bigint;
  nextAssignmentId: bigint;
  nextHistoryId: bigint;
}

const demoPassword = 'FacilityOS2026!';

describe('Manager request closeout (e2e)', () => {
  let app: INestApplication;
  let state: MockState;
  let prismaMock: Record<string, any>;

  const roles: MockRole[] = [
    { id: 1n, code: 'EMPLOYEE', name: 'Employee' },
    { id: 2n, code: 'TECHNICIAN', name: 'Technician' },
    { id: 3n, code: 'MANAGER', name: 'Manager' }
  ];
  const statuses: MockStatus[] = [
    { id: 1n, code: 'Submitted', name: 'Submitted' },
    { id: 2n, code: 'InReview', name: 'In Review' },
    { id: 3n, code: 'Assigned', name: 'Assigned' },
    { id: 4n, code: 'InProgress', name: 'In Progress' },
    { id: 5n, code: 'OnHold', name: 'On Hold' },
    { id: 6n, code: 'Resolved', name: 'Resolved' },
    { id: 7n, code: 'Closed', name: 'Closed' },
    { id: 8n, code: 'Rejected', name: 'Rejected' }
  ];
  const location = {
    id: 1n,
    floorNo: 3,
    roomCode: 'HQ-302',
    roomName: 'Conference Alpha',
    isActive: true
  };
  const category = { id: 1n, code: 'HVAC', name: 'HVAC', isActive: true };
  const priority = { id: 1n, code: 'HIGH', name: 'High', isActive: true };

  beforeAll(async () => {
    state = createInitialState();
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
    state = createInitialState();
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('closes a Resolved request, deactivates active assignment, writes history, and notifies requester plus technician', async () => {
    const seeded = seedRequest('Resolved', { activeAssignment: true });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/close`)
      .set('Authorization', `Bearer ${token}`)
      .send({ closingNote: '     ' });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('Closed'));
    expect(state.assignments[0]).toEqual(
      expect.objectContaining({
        isActive: false,
        unassignedByUserId: 3n,
        unassignmentReason: 'Request closed by manager'
      })
    );
    expect(state.statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        requestId: seeded.id,
        fromStatusId: statusId('Resolved'),
        toStatusId: statusId('Closed'),
        changedByUserId: 3n,
        note: 'Request closed by manager'
      })
    );
    expect(state.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: 1n,
          notificationType: NOTIFICATION_TYPES.REQUEST_CLOSED
        }),
        expect.objectContaining({
          recipientUserId: 2n,
          notificationType: NOTIFICATION_TYPES.REQUEST_CLOSED
        })
      ])
    );
    expect(response.body.data.status).toBe('Closed');
    expect(response.body.data.activeAssignment).toBeNull();
    expect(response.body.data.permissions).toEqual(
      expect.objectContaining({
        canClose: false,
        canReopen: true
      })
    );
  });

  it('rejects close from non-Resolved state with REQUEST_NOT_CLOSABLE', async () => {
    const seeded = seedRequest('InProgress', { activeAssignment: true });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/close`)
      .set('Authorization', `Bearer ${token}`)
      .send({ closingNote: 'Not ready to close' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.REQUEST_NOT_CLOSABLE);
    expect(seeded.currentStatusId).toBe(statusId('InProgress'));
    expect(state.assignments[0].isActive).toBe(true);
  });

  it('reopens Resolved to InProgress and keeps the active assignment', async () => {
    const seeded = seedRequest('Resolved', { activeAssignment: true });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/reopen`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Need to verify air handler at full load' });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('InProgress'));
    expect(state.assignments[0].isActive).toBe(true);
    expect(state.statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        fromStatusId: statusId('Resolved'),
        toStatusId: statusId('InProgress'),
        note: 'Need to verify air handler at full load'
      })
    );
    expect(state.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: 1n,
          notificationType: NOTIFICATION_TYPES.REQUEST_REOPENED
        }),
        expect.objectContaining({
          recipientUserId: 2n,
          notificationType: NOTIFICATION_TYPES.REQUEST_REOPENED
        })
      ])
    );
    expect(response.body.data.status).toBe('InProgress');
    expect(response.body.data.activeAssignment).toEqual(
      expect.objectContaining({ isActive: true })
    );
    expect(response.body.data.permissions).toEqual(
      expect.objectContaining({
        canClose: false,
        canReopen: false,
        canReassign: true
      })
    );
  });

  it('reopens Closed to InReview without recreating an assignment or notifying the old technician', async () => {
    const seeded = seedRequest('Closed', { inactiveAssignment: true });
    const token = await loginAs('manager.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/reopen`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'Quality check failed after employee review' });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('InReview'));
    expect(state.assignments).toHaveLength(1);
    expect(state.assignments[0].isActive).toBe(false);
    expect(state.notifications).toEqual([
      expect.objectContaining({
        recipientUserId: 1n,
        notificationType: NOTIFICATION_TYPES.REQUEST_REOPENED
      })
    ]);
    expect(response.body.data.activeAssignment).toBeNull();
    expect(response.body.data.permissions).toEqual(
      expect.objectContaining({
        canAssign: true,
        canClose: false,
        canReopen: false
      })
    );
  });

  it('validates close note and reopen reason length', async () => {
    const closeTarget = seedRequest('Resolved', { activeAssignment: true });
    const reopenTarget = seedRequest('Closed', { inactiveAssignment: true });
    const token = await loginAs('manager.demo');

    const closeResponse = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${closeTarget.id}/close`)
      .set('Authorization', `Bearer ${token}`)
      .send({ closingNote: 'bad' });
    const reopenResponse = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${reopenTarget.id}/reopen`)
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'bad' });

    expect(closeResponse.status).toBe(400);
    expect(closeResponse.body.error.details[0].field).toBe('closingNote');
    expect(reopenResponse.status).toBe(400);
    expect(reopenResponse.body.error.details[0].field).toBe('reason');
  });

  it('blocks employee and technician from manager closeout endpoints', async () => {
    const seeded = seedRequest('Resolved', { activeAssignment: true });
    const employeeToken = await loginAs('employee.demo');
    const technicianToken = await loginAs('technician.demo');

    const employeeResponse = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/close`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({});
    const technicianResponse = await request(app.getHttpServer())
      .post(`/api/v1/manager/requests/${seeded.id}/reopen`)
      .set('Authorization', `Bearer ${technicianToken}`)
      .send({ reason: 'Need manager permission to reopen' });

    expect(employeeResponse.status).toBe(403);
    expect(technicianResponse.status).toBe(403);
  });

  async function loginAs(username: string) {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: username, password: demoPassword });

    return response.body.data.accessToken as string;
  }

  function createInitialState(): MockState {
    const passwordHash = bcrypt.hashSync(demoPassword, 4);

    return {
      users: [
        createUser(1n, 'employee.demo', 'employee@facilityos.local', 'EMPLOYEE', passwordHash),
        createUser(2n, 'technician.demo', 'technician@facilityos.local', 'TECHNICIAN', passwordHash),
        createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
      ],
      requests: [],
      assignments: [],
      statusHistory: [],
      notifications: [],
      nextRequestId: 100n,
      nextAssignmentId: 200n,
      nextHistoryId: 500n
    };
  }

  function createPrismaMock() {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        ),
        findMany: jest.fn(({ where }: { where?: Record<string, unknown> }) =>
          Promise.resolve(state.users.filter((user) => matchesUserWhere(user, where)))
        )
      },
      requestStatus: {
        findUnique: jest.fn(({ where }: { where: { code: StatusCode } }) =>
          Promise.resolve(statuses.find((status) => status.code === where.code) ?? null)
        )
      },
      maintenanceRequest: {
        findUnique: jest.fn(({ where, include }: { where: { id: bigint }; include?: any }) =>
          Promise.resolve(
            withRequest(
              state.requests.find((item) => item.id === where.id) ?? null,
              include
            )
          )
        ),
        findFirst: jest.fn(({ where, include }: { where: Record<string, unknown>; include?: any }) =>
          Promise.resolve(
            withRequest(
              state.requests.find((item) => matchesRequestWhere(item, where)) ??
                null,
              include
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
            const target = state.requests.find(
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
      requestAssignment: {
        updateMany: jest.fn(
          ({
            where,
            data
          }: {
            where: { id: bigint; isActive: boolean };
            data: Partial<MockAssignment>;
          }) => {
            const target = state.assignments.find(
              (assignment) =>
                assignment.id === where.id && assignment.isActive === where.isActive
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
            id: state.nextHistoryId++,
            requestId: data.requestId as bigint,
            fromStatusId: (data.fromStatusId as bigint | null | undefined) ?? null,
            toStatusId: data.toStatusId as bigint,
            changedByUserId: data.changedByUserId as bigint,
            note: (data.note as string | null | undefined) ?? null,
            changedAt: new Date()
          };
          state.statusHistory.push(created);

          return Promise.resolve(created);
        })
      },
      notification: {
        create: jest.fn(({ data }: { data: unknown }) => {
          state.notifications.push(data);
          return Promise.resolve(data);
        })
      },
      $transaction: jest.fn((callback: (client: unknown) => unknown) =>
        callback(mock)
      )
    };

    return mock;
  }

  function seedRequest(
    statusCode: StatusCode,
    options: { activeAssignment?: boolean; inactiveAssignment?: boolean } = {}
  ) {
    const now = new Date();
    const created: MockMaintenanceRequest = {
      id: state.nextRequestId++,
      requesterId: 1n,
      locationId: location.id,
      reportedCategoryId: category.id,
      reportedPriorityId: priority.id,
      categoryId: category.id,
      priorityId: priority.id,
      currentStatusId: statusId(statusCode),
      ticketNo: `REQ-2026-${state.nextRequestId.toString().padStart(6, '0')}`,
      title: 'Cooling repair',
      description: 'Cooling unit requires manager verification.',
      dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      createdAt: now,
      updatedAt: now
    };
    state.requests.push(created);
    state.statusHistory.push({
      id: state.nextHistoryId++,
      requestId: created.id,
      fromStatusId: null,
      toStatusId: statusId('Submitted'),
      changedByUserId: 1n,
      note: 'Request submitted',
      changedAt: now
    });

    if (options.activeAssignment || options.inactiveAssignment) {
      state.assignments.push({
        id: state.nextAssignmentId++,
        requestId: created.id,
        technicianId: 2n,
        assignedByUserId: 3n,
        assignedAt: now,
        assignmentNote: 'Inspect cooling unit',
        isActive: Boolean(options.activeAssignment),
        unassignedAt: options.inactiveAssignment ? now : null,
        unassignedByUserId: options.inactiveAssignment ? 3n : null,
        unassignmentReason: options.inactiveAssignment
          ? 'Request closed by manager'
          : null,
        createdAt: now,
        updatedAt: now
      });
    }

    return created;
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

  function findUser(where: Record<string, unknown>) {
    if ('id' in where) {
      return state.users.find((user) => user.id === where.id) ?? null;
    }

    if ('username' in where) {
      return state.users.find((user) => user.username === where.username) ?? null;
    }

    if ('email' in where) {
      return state.users.find((user) => user.email === where.email) ?? null;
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

  function matchesRequestWhere(
    item: MockMaintenanceRequest,
    where: Record<string, unknown>
  ) {
    return !('id' in where) || item.id === where.id;
  }

  function withRequest(item: MockMaintenanceRequest | null, include?: any) {
    if (!item) {
      return null;
    }

    const onlyActive = include?.assignments?.where?.isActive === true;
    const assignments = state.assignments
      .filter(
        (assignment) =>
          assignment.requestId === item.id && (!onlyActive || assignment.isActive)
      )
      .map((assignment) => ({
        ...assignment,
        technician: userById(assignment.technicianId),
        assignedByUser: userById(assignment.assignedByUserId),
        unassignedByUser: assignment.unassignedByUserId
          ? userById(assignment.unassignedByUserId)
          : null,
        workLogs: []
      }));

    return {
      ...item,
      requester: userById(item.requesterId),
      currentStatus: statusById(item.currentStatusId),
      location,
      reportedCategory: category,
      reportedPriority: priority,
      category,
      priority,
      attachments: [],
      workStatusHistory: state.statusHistory
        .filter((history) => history.requestId === item.id)
        .map((history) => ({
          ...history,
          fromStatus: history.fromStatusId ? statusById(history.fromStatusId) : null,
          toStatus: statusById(history.toStatusId),
          changedByUser: userById(history.changedByUserId)
        })),
      assignments,
      _count: { attachments: 0 }
    };
  }

  function userById(id: bigint) {
    return state.users.find((user) => user.id === id)!;
  }

  function statusId(code: StatusCode) {
    return statuses.find((status) => status.code === code)!.id;
  }

  function statusById(id: bigint) {
    return statuses.find((status) => status.id === id)!;
  }
});
