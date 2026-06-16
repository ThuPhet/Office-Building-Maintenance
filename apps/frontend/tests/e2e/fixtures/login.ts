import { expect, type APIRequestContext, type Page } from '@playwright/test';

export type E2ERole = 'employee' | 'manager' | 'technician';

const apiBaseURL = process.env.E2E_API_BASE_URL ?? 'http://localhost:3000/api/v1';
const e2ePassword = 'FacilityOS2026!';

export const e2eUsers: Record<
  E2ERole,
  {
    username: string;
    password: string;
    landingPath: RegExp;
  }
> = {
  employee: {
    username: 'employee.demo',
    password: e2ePassword,
    landingPath: /\/employee\/requests$/
  },
  manager: {
    username: 'manager.demo',
    password: e2ePassword,
    landingPath: /\/manager\/dashboard$/
  },
  technician: {
    username: 'technician.demo',
    password: e2ePassword,
    landingPath: /\/technician\/dashboard$/
  }
};

export interface ApiEnvelope<TData> {
  success: boolean;
  data: TData;
}

export interface PaginatedResponse<TItem> {
  items: TItem[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface RequestSummary {
  id: string;
  ticketNo: string;
  title: string;
}

export async function loginAs(page: Page, role: E2ERole) {
  const user = e2eUsers[role];

  await page.goto('/login');
  await page.getByLabel('Username or email').fill(user.username);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(user.landingPath);
}

export async function logout(page: Page) {
  await page.goto('/logout');
  await expect(page).toHaveURL(/\/login$/);
}

export async function apiLogin(request: APIRequestContext, role: E2ERole) {
  const response = await request.post(`${apiBaseURL}/auth/login`, {
    data: {
      identifier: e2eUsers[role].username,
      password: e2eUsers[role].password
    }
  });

  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as ApiEnvelope<{ accessToken: string }>;

  return body.data.accessToken;
}

export function authHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`
  };
}

export function currentTicketNo(sequence: number) {
  return `REQ-${new Date().getUTCFullYear()}-${sequence
    .toString()
    .padStart(6, '0')}`;
}

export async function findManagerRequestByTicket(
  request: APIRequestContext,
  accessToken: string,
  ticketNo: string
) {
  const response = await request.get(
    `${apiBaseURL}/manager/requests?pageSize=100&search=${encodeURIComponent(
      ticketNo
    )}`,
    {
      headers: authHeaders(accessToken)
    }
  );

  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as ApiEnvelope<
    PaginatedResponse<RequestSummary>
  >;
  const item = body.data.items.find((candidate) => candidate.ticketNo === ticketNo);

  expect(item, `Expected seeded request ${ticketNo}`).toBeTruthy();
  return item!;
}

export async function findTechnicianTaskByTicket(
  request: APIRequestContext,
  accessToken: string,
  ticketNo: string
) {
  const response = await request.get(
    `${apiBaseURL}/technician/assignments?pageSize=100`,
    {
      headers: authHeaders(accessToken)
    }
  );

  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as ApiEnvelope<
    PaginatedResponse<RequestSummary>
  >;
  const item = body.data.items.find((candidate) => candidate.ticketNo === ticketNo);

  expect(item, `Expected seeded task ${ticketNo}`).toBeTruthy();
  return item!;
}
