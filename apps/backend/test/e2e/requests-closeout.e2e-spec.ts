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

interface MockAttachment {
  id: bigint;
  requestId: bigint;
  uploadedByUserId: bigint;
  attachmentType: string;
  originalFileName: string | null;
  storedFilePath: string;
  mimeType: string | null;
  fileSizeBytes: bigint | null;
  uploadedAt: Date;
}

interface MockState {
  users: MockUser[];
  maintenanceRequests: MockMaintenanceRequest[];
  statusHistory: MockStatusHistory[];
  requestAttachments: MockAttachment[];
  notifications: unknown[];
  sequenceValue: bigint;
  nextRequestId: bigint;
  nextHistoryId: bigint;
  nextAttachmentId: bigint;
}

const demoPassword = 'FacilityOS2026!';

describe('Employee requests close-out (e2e)', () => {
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
    state = createInitialState();
    prismaMock = createPrismaMock({
      getState: () => state,
      setState: (next) => {
        state = next;
      }
    });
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

  beforeEach(async () => {
    state = createInitialState();
    jest.clearAllMocks();
    storageMock.save.mockImplementation(
      async (scope: string, file: { originalname: string; mimetype: string; size: number }) => ({
        storedPath: `${scope}/${Date.now()}-${file.originalname}`,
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

  it('creates request with two attachments and stores file metadata', async () => {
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
          title: 'Two photos attached',
          description: 'Front and side photos attached.'
        })
      )
      .attach('files', Buffer.from('photo-1'), {
        filename: 'photo-1.jpg',
        contentType: 'image/jpeg'
      })
      .attach('files', Buffer.from('photo-2'), {
        filename: 'photo-2.png',
        contentType: 'image/png'
      });

    expect(response.status).toBe(201);
    expect(response.body.data.attachments).toHaveLength(2);
    expect(storageMock.save).toHaveBeenCalledTimes(2);
    expect(state.maintenanceRequests).toHaveLength(1);
    expect(state.requestAttachments).toHaveLength(2);
  });

  it('rejects uploads with more than 3 files and creates nothing', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          title: 'Too many files request'
        })
      )
      .attach('files', Buffer.from('1'), {
        filename: '1.jpg',
        contentType: 'image/jpeg'
      })
      .attach('files', Buffer.from('2'), {
        filename: '2.jpg',
        contentType: 'image/jpeg'
      })
      .attach('files', Buffer.from('3'), {
        filename: '3.jpg',
        contentType: 'image/jpeg'
      })
      .attach('files', Buffer.from('4'), {
        filename: '4.jpg',
        contentType: 'image/jpeg'
      });

    expect(response.status).toBe(400);
    expect(state.maintenanceRequests).toHaveLength(0);
    expect(state.statusHistory).toHaveLength(0);
    expect(state.requestAttachments).toHaveLength(0);
  });

  it('rejects file extension outside allowed upload policy', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          title: 'Wrong extension file'
        })
      )
      .attach('files', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain'
      });

    expect(response.status).toBe(400);
    expect(response.body.error.details.field).toBe('files');
    expect(state.maintenanceRequests).toHaveLength(0);
    expect(state.requestAttachments).toHaveLength(0);
  });

  it('uses requester identity from auth context and ignores top-level client field', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field('requesterId', '999999')
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          title: 'Auth identity must be used'
        })
      );

    expect(response.status).toBe(201);
    expect(state.maintenanceRequests[0].requesterId).toBe(1n);
  });

  it('generates unique sequential ticket numbers under concurrent submit', async () => {
    const token = await loginAs('employee.demo');

    const responses = await Promise.all(
      Array.from({ length: 5 }).map((_, index) =>
        request(app.getHttpServer())
          .post('/api/v1/requests')
          .set('Authorization', `Bearer ${token}`)
          .field(
            'payload',
            JSON.stringify({
              locationId: 1,
              title: `Concurrent request ${index + 1}`
            })
          )
      )
    );

    responses.forEach((response) => expect(response.status).toBe(201));
    const ticketNumbers = responses.map((response) => response.body.data.ticketNo);
    const uniqueTicketNumbers = new Set(ticketNumbers);

    expect(uniqueTicketNumbers.size).toBe(5);

    const numericSuffixes = ticketNumbers
      .map((ticketNo) => Number(ticketNo.split('-')[2]))
      .sort((a, b) => a - b);
    expect(numericSuffixes).toEqual([1, 2, 3, 4, 5]);
  });

  it('rolls back request, history, and attachments when storage fails mid-transaction', async () => {
    const token = await loginAs('employee.demo');

    storageMock.save
      .mockResolvedValueOnce({
        storedPath: 'requests/100/first.jpg',
        size: 100,
        mimeType: 'image/jpeg',
        originalName: 'first.jpg'
      })
      .mockRejectedValueOnce(new Error('Disk write failed'));

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          title: 'Rollback check'
        })
      )
      .attach('files', Buffer.from('one'), {
        filename: 'first.jpg',
        contentType: 'image/jpeg'
      })
      .attach('files', Buffer.from('two'), {
        filename: 'second.jpg',
        contentType: 'image/jpeg'
      });

    expect(response.status).toBe(500);
    expect(state.maintenanceRequests).toHaveLength(0);
    expect(state.statusHistory).toHaveLength(0);
    expect(state.requestAttachments).toHaveLength(0);
    expect(storageMock.remove).toHaveBeenCalledWith('requests/100/first.jpg');
  });

  it('keeps successful request creation when manager notification fails', async () => {
    const token = await loginAs('employee.demo');
    prismaMock.notification.create.mockRejectedValueOnce(
      new Error('Notify failed')
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .field(
        'payload',
        JSON.stringify({
          locationId: 1,
          title: 'Notify best effort check'
        })
      );

    expect(response.status).toBe(201);
    expect(state.maintenanceRequests).toHaveLength(1);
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
        createUser(2n, 'employee.two', 'employee.two@facilityos.local', 'EMPLOYEE', passwordHash),
        createUser(3n, 'manager.demo', 'manager@facilityos.local', 'MANAGER', passwordHash)
      ],
      maintenanceRequests: [],
      statusHistory: [],
      requestAttachments: [],
      notifications: [],
      sequenceValue: 0n,
      nextRequestId: 100n,
      nextHistoryId: 500n,
      nextAttachmentId: 900n
    };
  }

  function createPrismaMock({
    getState,
    setState
  }: {
    getState: () => MockState;
    setState: (next: MockState) => void;
  }) {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(getState().users, where))
        ),
        findMany: jest.fn(({ where }: { where?: Record<string, unknown> }) =>
          Promise.resolve(getState().users.filter((user) => matchesUserWhere(user, where)))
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
        upsert: jest.fn(({ create }: { create: { name: string; value: bigint } }) => {
          const current = getState();
          const nextValue = current.sequenceValue + 1n;
          setState({
            ...current,
            sequenceValue: nextValue
          });

          return Promise.resolve({
            name: create.name,
            value: nextValue
          });
        })
      },
      maintenanceRequest: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const current = getState();
          const now = new Date();
          const created: MockMaintenanceRequest = {
            id: current.nextRequestId,
            requesterId: data.requesterId as bigint,
            locationId: data.locationId as bigint,
            reportedCategoryId:
              (data.reportedCategoryId as bigint | null | undefined) ?? null,
            reportedPriorityId:
              (data.reportedPriorityId as bigint | null | undefined) ?? null,
            currentStatusId: data.currentStatusId as bigint,
            ticketNo: String(data.ticketNo),
            title: String(data.title),
            description: (data.description as string | null | undefined) ?? null,
            dueAt: null,
            createdAt: now,
            updatedAt: now
          };

          setState({
            ...current,
            maintenanceRequests: [...current.maintenanceRequests, created],
            nextRequestId: current.nextRequestId + 1n
          });

          return Promise.resolve(created);
        }),
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn()
      },
      statusHistory: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const current = getState();
          const created: MockStatusHistory = {
            id: current.nextHistoryId,
            requestId: data.requestId as bigint,
            fromStatusId: (data.fromStatusId as bigint | null | undefined) ?? null,
            toStatusId: data.toStatusId as bigint,
            changedByUserId: data.changedByUserId as bigint,
            note: (data.note as string | null | undefined) ?? null,
            changedAt: new Date()
          };

          setState({
            ...current,
            statusHistory: [...current.statusHistory, created],
            nextHistoryId: current.nextHistoryId + 1n
          });

          return Promise.resolve(created);
        })
      },
      requestAttachment: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
          const current = getState();
          const created: MockAttachment = {
            id: current.nextAttachmentId,
            requestId: data.requestId as bigint,
            uploadedByUserId: data.uploadedByUserId as bigint,
            attachmentType: String(data.attachmentType),
            originalFileName: (data.originalFileName as string | null) ?? null,
            storedFilePath: String(data.storedFilePath),
            mimeType: (data.mimeType as string | null) ?? null,
            fileSizeBytes: (data.fileSizeBytes as bigint | null) ?? null,
            uploadedAt: new Date()
          };

          setState({
            ...current,
            requestAttachments: [...current.requestAttachments, created],
            nextAttachmentId: current.nextAttachmentId + 1n
          });

          return Promise.resolve(created);
        }),
        findFirst: jest.fn()
      },
      notification: {
        create: jest.fn(({ data }: { data: unknown }) => {
          const current = getState();
          setState({
            ...current,
            notifications: [...current.notifications, data]
          });
          return Promise.resolve(data);
        })
      },
      $transaction: jest.fn(async (callback: (client: unknown) => Promise<unknown>) => {
        const base = getState();
        const draft = cloneState(base);
        const txClient = createTransactionalClient(draft);
        const result = await callback(txClient);
        setState(draft);
        return result;
      })
    };

    return mock;
  }

  function createTransactionalClient(draft: MockState) {
    return {
      appSequence: {
        upsert: ({ create }: { create: { name: string; value: bigint } }) => {
          draft.sequenceValue += 1n;
          return Promise.resolve({ name: create.name, value: draft.sequenceValue });
        }
      },
      maintenanceRequest: {
        create: ({ data }: { data: Record<string, unknown> }) => {
          const now = new Date();
          const created: MockMaintenanceRequest = {
            id: draft.nextRequestId,
            requesterId: data.requesterId as bigint,
            locationId: data.locationId as bigint,
            reportedCategoryId:
              (data.reportedCategoryId as bigint | null | undefined) ?? null,
            reportedPriorityId:
              (data.reportedPriorityId as bigint | null | undefined) ?? null,
            currentStatusId: data.currentStatusId as bigint,
            ticketNo: String(data.ticketNo),
            title: String(data.title),
            description: (data.description as string | null | undefined) ?? null,
            dueAt: null,
            createdAt: now,
            updatedAt: now
          };

          draft.maintenanceRequests.push(created);
          draft.nextRequestId += 1n;

          return Promise.resolve(created);
        }
      },
      statusHistory: {
        create: ({ data }: { data: Record<string, unknown> }) => {
          const created: MockStatusHistory = {
            id: draft.nextHistoryId,
            requestId: data.requestId as bigint,
            fromStatusId: (data.fromStatusId as bigint | null | undefined) ?? null,
            toStatusId: data.toStatusId as bigint,
            changedByUserId: data.changedByUserId as bigint,
            note: (data.note as string | null | undefined) ?? null,
            changedAt: new Date()
          };

          draft.statusHistory.push(created);
          draft.nextHistoryId += 1n;

          return Promise.resolve(created);
        }
      },
      requestAttachment: {
        create: ({ data }: { data: Record<string, unknown> }) => {
          const created: MockAttachment = {
            id: draft.nextAttachmentId,
            requestId: data.requestId as bigint,
            uploadedByUserId: data.uploadedByUserId as bigint,
            attachmentType: String(data.attachmentType),
            originalFileName: (data.originalFileName as string | null) ?? null,
            storedFilePath: String(data.storedFilePath),
            mimeType: (data.mimeType as string | null) ?? null,
            fileSizeBytes: (data.fileSizeBytes as bigint | null) ?? null,
            uploadedAt: new Date()
          };

          draft.requestAttachments.push(created);
          draft.nextAttachmentId += 1n;

          return Promise.resolve(created);
        }
      }
    };
  }

  function cloneState(input: MockState): MockState {
    return {
      users: input.users.map((user) => ({ ...user, role: { ...user.role } })),
      maintenanceRequests: input.maintenanceRequests.map((item) => ({
        ...item,
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt),
        dueAt: item.dueAt ? new Date(item.dueAt) : item.dueAt
      })),
      statusHistory: input.statusHistory.map((item) => ({
        ...item,
        changedAt: new Date(item.changedAt)
      })),
      requestAttachments: input.requestAttachments.map((item) => ({
        ...item,
        uploadedAt: new Date(item.uploadedAt)
      })),
      notifications: [...input.notifications],
      sequenceValue: input.sequenceValue,
      nextRequestId: input.nextRequestId,
      nextHistoryId: input.nextHistoryId,
      nextAttachmentId: input.nextAttachmentId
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

  function findUser(users: MockUser[], where: Record<string, unknown>) {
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
