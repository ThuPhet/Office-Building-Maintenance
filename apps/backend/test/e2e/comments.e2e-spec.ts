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

interface MockUser {
  id: bigint;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string;
  accountStatus: string;
  createdAt: Date;
  role: {
    id: bigint;
    code: RoleCode;
    name: string;
  };
}

interface MockRequest {
  id: bigint;
  requesterId: bigint;
  ticketNo: string;
  title: string;
}

interface MockAssignment {
  requestId: bigint;
  technicianId: bigint;
  isActive: boolean;
}

interface MockComment {
  id: bigint;
  requestId: bigint;
  authorUserId: bigint;
  parentCommentId?: bigint | null;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  isEdited: boolean;
}

const demoPassword = 'FacilityOS2026!';

describe('Comments API (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let requests: MockRequest[];
  let assignments: MockAssignment[];
  let comments: MockComment[];
  let notifications: unknown[];
  let nextCommentId: bigint;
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
      createUser(2n, 'employee.other', 'EMPLOYEE', passwordHash),
      createUser(3n, 'technician.demo', 'TECHNICIAN', passwordHash),
      createUser(4n, 'manager.demo', 'MANAGER', passwordHash)
    ];
    requests = [{ id: 100n, requesterId: 1n, ticketNo: 'REQ-2026-000100', title: 'AC broken' }];
    assignments = [{ requestId: 100n, technicianId: 3n, isActive: true }];
    nextCommentId = 1n;
    comments = [
      createComment(100n, 4n, 'Manager update'),
      createComment(100n, 1n, 'Employee reply', 1n)
    ];
    notifications = [];
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns a one-level thread for a visible request', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .get('/api/v1/requests/100/comments')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].replies).toHaveLength(1);
  });

  it('returns 404 when an employee cannot see the request', async () => {
    const token = await loginAs('employee.other');

    const response = await request(app.getHttpServer())
      .get('/api/v1/requests/100/comments')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });

  it('rejects replies to replies with INVALID_REPLY_TARGET', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests/100/comments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        content: 'Nested reply should fail',
        parentCommentId: 2
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe(ERROR_CODES.INVALID_REPLY_TARGET);
  });

  it('posts a top-level comment and notifies the active technician', async () => {
    const token = await loginAs('employee.demo');

    const response = await request(app.getHttpServer())
      .post('/api/v1/requests/100/comments')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Any update from the field?' });

    expect(response.status).toBe(201);
    expect(response.body.data.content).toBe('Any update from the field?');
    expect(notifications).toEqual([
      expect.objectContaining({
        recipientUserId: 3n,
        notificationType: NOTIFICATION_TYPES.COMMENT_ADDED
      })
    ]);
  });

  function createPrismaMock() {
    const mock: Record<string, any> = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(findUser(where))
        )
      },
      maintenanceRequest: {
        findUnique: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(requests.find((item) => item.id === where.id) ?? null)
        ),
        findFirst: jest.fn(({ where }: { where: Record<string, unknown> }) =>
          Promise.resolve(requests.find((item) => matchesRequestWhere(item, where)) ?? null)
        ),
        findUniqueOrThrow: jest.fn(({ where }: { where: { id: bigint } }) => {
          const item = requests.find((requestItem) => requestItem.id === where.id);

          if (!item) {
            throw new Error('Request not found');
          }

          return Promise.resolve({
            ...item,
            assignments: assignments.filter(
              (assignment) =>
                assignment.requestId === item.id && assignment.isActive
            )
          });
        })
      },
      requestComment: {
        findMany: jest.fn(({ where }: { where: { requestId: bigint } }) =>
          Promise.resolve(
            comments
              .filter((comment) => comment.requestId === where.requestId)
              .map(withAuthor)
          )
        ),
        count: jest.fn(({ where }: { where: { requestId: bigint } }) =>
          Promise.resolve(
            comments.filter((comment) => comment.requestId === where.requestId)
              .length
          )
        ),
        findFirst: jest.fn(({ where }: any) =>
          Promise.resolve(
            comments.find(
              (comment) =>
                comment.id === where.id && comment.requestId === where.requestId
            ) ?? null
          )
        ),
        create: jest.fn(({ data }: any) => {
          const created = createComment(
            data.requestId,
            data.authorUserId,
            data.content,
            data.parentCommentId
          );
          comments.push(created);
          return Promise.resolve(created);
        }),
        findUniqueOrThrow: jest.fn(({ where }: { where: { id: bigint } }) =>
          Promise.resolve(withAuthor(comments.find((comment) => comment.id === where.id)!))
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
    roleCode: RoleCode,
    passwordHash: string
  ): MockUser {
    return {
      id,
      username,
      email: `${username}@facilityos.local`,
      passwordHash,
      fullName: username,
      accountStatus: 'Active',
      createdAt: new Date('2026-04-01T00:00:00.000Z'),
      role: {
        id,
        code: roleCode,
        name: roleCode
      }
    };
  }

  function createComment(
    requestId: bigint,
    authorUserId: bigint,
    content: string,
    parentCommentId: bigint | null = null
  ): MockComment {
    return {
      id: nextCommentId++,
      requestId,
      authorUserId,
      parentCommentId,
      content,
      createdAt: new Date(Number(nextCommentId) * 1000),
      updatedAt: new Date(Number(nextCommentId) * 1000),
      isEdited: false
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

  function matchesRequestWhere(
    item: MockRequest,
    where: Record<string, unknown>
  ) {
    if ('id' in where && item.id !== where.id) {
      return false;
    }

    if ('requesterId' in where && item.requesterId !== where.requesterId) {
      return false;
    }

    if (
      'assignments' in where &&
      typeof where.assignments === 'object' &&
      where.assignments !== null &&
      'some' in where.assignments
    ) {
      const some = (where.assignments as { some: Record<string, unknown> }).some;

      return assignments.some(
        (assignment) =>
          assignment.requestId === item.id &&
          assignment.technicianId === some.technicianId &&
          assignment.isActive === some.isActive
      );
    }

    return true;
  }

  function withAuthor(comment: MockComment) {
    const author = users.find((user) => user.id === comment.authorUserId)!;

    return {
      ...comment,
      author: {
        id: author.id,
        username: author.username,
        fullName: author.fullName
      }
    };
  }
});
