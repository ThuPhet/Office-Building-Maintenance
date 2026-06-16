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
import { STORAGE_ADAPTER } from '../../src/common/storage/storage.constants';
import { NOTIFICATION_TYPES } from '../../src/modules/notifications/notifications.constants';

type RoleCode = 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';
type StatusCode =
  | 'Submitted'
  | 'InReview'
  | 'Assigned'
  | 'InProgress'
  | 'OnHold'
  | 'Resolved';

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

interface MockWorkLog {
  id: bigint;
  assignmentId: bigint;
  loggedByUserId: bigint;
  logNote: string;
  timeSpentMinutes: number;
  loggedAt: Date;
  createdAt: Date;
}

interface MockAttachment {
  id: bigint;
  requestId: bigint;
  uploadedByUserId: bigint;
  attachmentType?: string | null;
  originalFileName?: string | null;
  storedFilePath?: string | null;
  mimeType?: string | null;
  fileSizeBytes?: bigint | null;
  uploadedAt: Date;
  createdAt: Date;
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
  workLogs: MockWorkLog[];
  attachments: MockAttachment[];
  statusHistory: MockStatusHistory[];
  notifications: unknown[];
  nextRequestId: bigint;
  nextAssignmentId: bigint;
  nextWorkLogId: bigint;
  nextAttachmentId: bigint;
  nextHistoryId: bigint;
}

const demoPassword = 'FacilityOS2026!';

describe('Technician execution and resolve (e2e)', () => {
  let app: INestApplication;
  let state: MockState;
  let prismaMock: Record<string, any>;
  let storageMock: {
    save: jest.Mock;
    remove: jest.Mock;
  };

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
    { id: 6n, code: 'Resolved', name: 'Resolved' }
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
    storageMock = {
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

  beforeEach(() => {
    state = createInitialState();
    jest.clearAllMocks();
    storageMock.save.mockImplementation(
      async (scope: string, file: { originalname: string; mimetype: string; size: number }) => ({
        storedPath: `${scope}/${file.originalname}`,
        size: file.size,
        mimeType: file.mimetype,
        originalName: file.originalname
      })
    );
    storageMock.remove.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    await app.close();
  });

  it('starts work from Assigned and writes status history, work log, and notification', async () => {
    const seeded = seedTask('Assigned');
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/technician/assignments/${seeded.id}/work-logs`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        logNote: 'Started cooling diagnostics',
        statusTransition: 'START_WORK',
        timeSpentMinutes: 20
      });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('InProgress'));
    expect(state.workLogs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          logNote: 'Started cooling diagnostics',
          timeSpentMinutes: 20
        })
      ])
    );
    expect(state.statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        fromStatusId: statusId('Assigned'),
        toStatusId: statusId('InProgress'),
        changedByUserId: 2n
      })
    );
    expect(state.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: 3n,
          notificationType: NOTIFICATION_TYPES.WORK_STATUS_CHANGED
        })
      ])
    );
    expect(response.body.data.permissions.canPutOnHold).toBe(true);
  });

  it('rejects invalid status transitions without creating a work log', async () => {
    const seeded = seedTask('Assigned');
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/technician/assignments/${seeded.id}/work-logs`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        logNote: 'Trying to pause before work starts',
        statusTransition: 'PUT_ON_HOLD'
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.INVALID_STATUS_TRANSITION);
    expect(seeded.currentStatusId).toBe(statusId('Assigned'));
    expect(state.workLogs).toHaveLength(0);
  });

  it('uploads technician evidence and enables resolve permission', async () => {
    const seeded = seedTask('InProgress');
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/technician/assignments/${seeded.id}/evidence`)
      .set('Authorization', `Bearer ${token}`)
      .field('label', 'BEFORE')
      .attach('files', Buffer.from('photo'), {
        filename: 'before.png',
        contentType: 'image/png'
      });

    expect(response.status).toBe(200);
    expect(state.attachments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attachmentType: 'TECHNICIAN_EVIDENCE_BEFORE',
          originalFileName: 'before.png'
        })
      ])
    );
    expect(response.body.data.permissions.canResolve).toBe(true);
  });

  it('rejects resolve without technician evidence', async () => {
    const seeded = seedTask('InProgress');
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/technician/assignments/${seeded.id}/resolve`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completionNote: 'Work completed and verified' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.RESOLVE_REQUIRES_EVIDENCE);
    expect(seeded.currentStatusId).toBe(statusId('InProgress'));
  });

  it('resolves InProgress task with evidence and notifies manager plus requester', async () => {
    const seeded = seedTask('InProgress');
    state.attachments.push(createAttachment(seeded.id, 'TECHNICIAN_EVIDENCE_AFTER'));
    const token = await loginAs('technician.demo');

    const response = await request(app.getHttpServer())
      .post(`/api/v1/technician/assignments/${seeded.id}/resolve`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completionNote: 'Replaced relay and verified cooling' });

    expect(response.status).toBe(200);
    expect(seeded.currentStatusId).toBe(statusId('Resolved'));
    expect(state.statusHistory.at(-1)).toEqual(
      expect.objectContaining({
        fromStatusId: statusId('InProgress'),
        toStatusId: statusId('Resolved'),
        note: 'Replaced relay and verified cooling'
      })
    );
    expect(state.workLogs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          logNote: 'Marked as Resolved: Replaced relay and verified cooling'
        })
      ])
    );
    expect(state.notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recipientUserId: 1n,
          notificationType: NOTIFICATION_TYPES.REQUEST_RESOLVED
        }),
        expect.objectContaining({
          recipientUserId: 3n,
          notificationType: NOTIFICATION_TYPES.REQUEST_RESOLVED
        })
      ])
    );
    expect(response.body.data.status).toBe('Resolved');
    expect(response.body.data.permissions.canResolve).toBe(false);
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
        createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash),
        createUser(4n, 'technician.other', 'technician.other@facilityos.local', 'TECHNICIAN', passwordHash)
      ],
      requests: [],
      assignments: [],
      workLogs: [],
      attachments: [],
      statusHistory: [],
      notifications: [],
      nextRequestId: 100n,
      nextAssignmentId: 200n,
      nextWorkLogId: 300n,
      nextAttachmentId: 400n,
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
        findFirst: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(withDetail(state.requests.find((item) => matchesRequestWhere(item, where)) ?? null, where))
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
      workLog: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const created: MockWorkLog = {
            id: state.nextWorkLogId++,
            assignmentId: data.assignmentId as bigint,
            loggedByUserId: data.loggedByUserId as bigint,
            logNote: String(data.logNote),
            timeSpentMinutes: Number(data.timeSpentMinutes ?? 0),
            loggedAt: new Date(),
            createdAt: new Date()
          };
          state.workLogs.push(created);

          return Promise.resolve(created);
        })
      },
      requestAttachment: {
        count: jest.fn(({ where }: { where: Record<string, any> }) =>
          Promise.resolve(
            state.attachments.filter(
              (attachment) =>
                attachment.requestId === where.requestId &&
                String(attachment.attachmentType ?? '').startsWith(
                  where.attachmentType.startsWith
                )
            ).length
          )
        ),
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const created = createAttachment(
            data.requestId as bigint,
            String(data.attachmentType),
            {
              uploadedByUserId: data.uploadedByUserId as bigint,
              originalFileName: data.originalFileName as string,
              storedFilePath: data.storedFilePath as string,
              mimeType: data.mimeType as string,
              fileSizeBytes: data.fileSizeBytes as bigint
            }
          );
          state.attachments.push(created);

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

  function seedTask(statusCode: StatusCode) {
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
      description: 'Cooling unit requires technician work.',
      dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      createdAt: now,
      updatedAt: now
    };
    state.requests.push(created);
    state.assignments.push({
      id: state.nextAssignmentId++,
      requestId: created.id,
      technicianId: 2n,
      assignedByUserId: 3n,
      assignedAt: now,
      assignmentNote: 'Inspect cooling unit',
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    return created;
  }

  function createAttachment(
    requestId: bigint,
    attachmentType: string,
    overrides: Partial<MockAttachment> = {}
  ): MockAttachment {
    return {
      id: state.nextAttachmentId++,
      requestId,
      uploadedByUserId: overrides.uploadedByUserId ?? 2n,
      attachmentType,
      originalFileName: overrides.originalFileName ?? 'evidence.png',
      storedFilePath: overrides.storedFilePath ?? 'requests/100/evidence/evidence.png',
      mimeType: overrides.mimeType ?? 'image/png',
      fileSizeBytes: overrides.fileSizeBytes ?? 1024n,
      uploadedAt: new Date(),
      createdAt: new Date()
    };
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
    if ('id' in where && item.id !== where.id) {
      return false;
    }

    if (
      'assignments' in where &&
      typeof where.assignments === 'object' &&
      where.assignments !== null &&
      'some' in where.assignments
    ) {
      const some = (where.assignments as { some: Record<string, unknown> }).some;
      const hasAssignment = state.assignments.some(
        (assignment) =>
          assignment.requestId === item.id &&
          assignment.technicianId === some.technicianId &&
          assignment.isActive === some.isActive
      );

      if (!hasAssignment) {
        return false;
      }
    }

    return true;
  }

  function withDetail(
    item: MockMaintenanceRequest | null,
    where: Record<string, unknown>
  ) {
    if (!item) {
      return null;
    }

    const technicianId = extractTechnicianId(where);
    const assignments = state.assignments
      .filter(
        (assignment) =>
          assignment.requestId === item.id &&
          assignment.isActive &&
          (!technicianId || assignment.technicianId === technicianId)
      )
      .map((assignment) => ({
        ...assignment,
        technician: userById(assignment.technicianId),
        assignedByUser: userById(assignment.assignedByUserId),
        unassignedByUser: assignment.unassignedByUserId
          ? userById(assignment.unassignedByUserId)
          : null,
        workLogs: state.workLogs
          .filter((workLog) => workLog.assignmentId === assignment.id)
          .map((workLog) => ({
            ...workLog,
            loggedByUser: userById(workLog.loggedByUserId)
          }))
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
      attachments: state.attachments.filter(
        (attachment) => attachment.requestId === item.id
      ),
      workStatusHistory: state.statusHistory
        .filter((history) => history.requestId === item.id)
        .map((history) => ({
          ...history,
          fromStatus: history.fromStatusId ? statusById(history.fromStatusId) : null,
          toStatus: statusById(history.toStatusId),
          changedByUser: userById(history.changedByUserId)
        })),
      assignments,
      _count: {
        attachments: state.attachments.filter(
          (attachment) => attachment.requestId === item.id
        ).length
      }
    };
  }

  function extractTechnicianId(where: Record<string, unknown>) {
    if (
      'assignments' in where &&
      typeof where.assignments === 'object' &&
      where.assignments !== null &&
      'some' in where.assignments
    ) {
      return (where.assignments as { some: { technicianId?: bigint } }).some
        .technicianId;
    }

    return undefined;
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
