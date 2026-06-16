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

const demoPassword = 'FacilityOS2026!';

interface MockUser {
  id: bigint;
  username: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  accountStatus: string;
  createdAt: Date;
  role: {
    code: 'EMPLOYEE' | 'TECHNICIAN' | 'MANAGER';
  };
}

describe('Auth endpoints (e2e)', () => {
  let app: INestApplication;
  let users: MockUser[];
  let storageMock: {
    save: jest.Mock;
    remove: jest.Mock;
  };

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(demoPassword, 4);
    users = [
      {
        id: 1n,
        username: 'employee.demo',
        email: 'employee@facilityos.local',
        passwordHash,
        fullName: 'Employee Demo',
        phone: null,
        avatarUrl: null,
        accountStatus: 'Active',
        createdAt: new Date('2026-04-01T00:00:00.000Z'),
        role: { code: 'EMPLOYEE' }
      },
      {
        id: 2n,
        username: 'technician.demo',
        email: 'technician@facilityos.local',
        passwordHash,
        fullName: 'Technician Demo',
        phone: '0901234567',
        avatarUrl: null,
        accountStatus: 'Active',
        createdAt: new Date('2026-04-02T00:00:00.000Z'),
        role: { code: 'TECHNICIAN' }
      },
      {
        id: 3n,
        username: 'manager.demo',
        email: 'manager@facilityos.local',
        passwordHash,
        fullName: 'Manager Demo',
        phone: null,
        avatarUrl: null,
        accountStatus: 'Active',
        createdAt: new Date('2026-04-03T00:00:00.000Z'),
        role: { code: 'MANAGER' }
      },
      {
        id: 4n,
        username: 'locked.demo',
        email: 'locked@facilityos.local',
        passwordHash,
        fullName: 'Locked Demo',
        phone: null,
        avatarUrl: null,
        accountStatus: 'Locked',
        createdAt: new Date('2026-04-04T00:00:00.000Z'),
        role: { code: 'EMPLOYEE' }
      }
    ];

    const prismaMock = {
      user: {
        findUnique: jest.fn(({ where }: { where: Record<string, unknown> }) => {
          const found = users.find((user) => {
            if ('id' in where) {
              return user.id === where.id;
            }

            if ('username' in where) {
              return user.username === where.username;
            }

            return user.email === where.email;
          });

          return Promise.resolve(found ?? null);
        }),
        findFirst: jest.fn(({ where }: { where: Record<string, any> }) => {
          const found = users.find(
            (user) =>
              user.id === where.id &&
              user.role.code === where.role?.code
          );

          return Promise.resolve(
            found
              ? {
                  ...found,
                  assignedRequests: []
                }
              : null
          );
        }),
        update: jest.fn(({ where, data }: { where: { id: bigint }; data: any }) => {
          const found = users.find((user) => user.id === where.id);

          if (!found) {
            return Promise.resolve(null);
          }

          Object.assign(found, data);

          return Promise.resolve(found);
        })
      },
      notification: {
        create: jest.fn()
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
      }
    };
    storageMock = {
      save: jest.fn(() =>
        Promise.resolve({
          storedPath: 'avatars/2/avatar.png',
          size: 7,
          mimeType: 'image/png',
          originalName: 'avatar.png'
        })
      ),
      remove: jest.fn(() => Promise.resolve())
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

  afterAll(async () => {
    await app.close();
  });

  it('logs in with username and sets refresh cookie', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'manager.demo', password: demoPassword });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          accessToken: expect.any(String),
          user: expect.objectContaining({
            username: 'manager.demo',
            role: 'MANAGER'
          })
        })
      })
    );
    expect(response.headers['set-cookie'][0]).toContain('refresh_token=');
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  it('logs in with email', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'employee@facilityos.local', password: demoPassword });

    expect(response.status).toBe(200);
    expect(response.body.data.user.username).toBe('employee.demo');
  });

  it('rejects an invalid password', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'manager.demo', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects locked accounts', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'locked.demo', password: demoPassword });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('requires auth for current user', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/auth/me');

    expect(response.status).toBe(401);
  });

  it('returns current user with a valid access token', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'technician.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        username: 'technician.demo',
        role: 'TECHNICIAN',
        phone: '0901234567',
        createdAt: '2026-04-02T00:00:00.000Z'
      })
    );
  });

  it('updates current user profile fields', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'technician.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .patch('/api/v1/auth/profile')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .send({
        fullName: 'Technician Updated',
        phone: '0907654321'
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        fullName: 'Technician Updated',
        phone: '0907654321'
      })
    );
  });

  it('updates current user avatar image', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'technician.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/avatar')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .attach('avatar', Buffer.from('avatar'), {
        filename: 'avatar.png',
        contentType: 'image/png'
      });

    expect(response.status).toBe(200);
    expect(response.body.data.avatarUrl).toBe('/uploads/avatars/2/avatar.png');
    expect(storageMock.save).toHaveBeenCalledWith(
      'avatars/2',
      expect.objectContaining({
        originalname: 'avatar.png',
        mimetype: 'image/png'
      })
    );
  });

  it('rejects password change when the current password is wrong', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'manager.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`)
      .send({
        currentPassword: 'WrongPassword2026!',
        newPassword: 'FacilityOS2027!'
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns the authenticated technician profile', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'technician.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .get('/api/v1/technician/profile')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.profile).toEqual(
      expect.objectContaining({
        username: 'technician.demo',
        fullName: 'Technician Updated'
      })
    );
    expect(response.body.data.stats).toEqual(
      expect.objectContaining({
        activeAssignmentCount: 0,
        completedAssignmentCount: 0,
        inProgressAssignmentCount: 0,
        overdueAssignmentCount: 0
      })
    );
  });

  it('requires refresh cookie for refresh', async () => {
    const response = await request(app.getHttpServer()).post(
      '/api/v1/auth/refresh'
    );

    expect(response.status).toBe(401);
  });

  it('refreshes access token from valid cookie', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'employee.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', loginResponse.headers['set-cookie']);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        accessToken: expect.any(String),
        user: expect.objectContaining({
          username: 'employee.demo'
        })
      })
    );
  });

  it('clears refresh cookie on logout', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: 'manager.demo', password: demoPassword });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${loginResponse.body.data.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie'][0]).toContain('Max-Age=0');
  });
});
