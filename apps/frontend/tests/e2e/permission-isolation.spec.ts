import { expect, test } from '@playwright/test';

import {
  apiLogin,
  authHeaders,
  currentTicketNo,
  findManagerRequestByTicket,
  loginAs,
  logout
} from './fixtures/login';

const apiBaseURL = process.env.E2E_API_BASE_URL ?? 'http://localhost:3000/api/v1';

test.describe('permission isolation', () => {
  test('blocks wrong-role routes and API access', async ({ page, request }) => {
    await loginAs(page, 'employee');
    await page.goto('/manager/dashboard');
    await expect(page).toHaveURL(/\/403$/);

    await logout(page);
    await loginAs(page, 'technician');
    await page.goto('/manager/requests');
    await expect(page).toHaveURL(/\/403$/);

    const unauthenticated = await request.get(`${apiBaseURL}/manager/dashboard`);
    expect(unauthenticated.status()).toBe(401);

    const employeeToken = await apiLogin(request, 'employee');
    const forbidden = await request.get(`${apiBaseURL}/manager/dashboard`, {
      headers: authHeaders(employeeToken)
    });
    expect(forbidden.status()).toBe(403);
  });

  test('returns not found for employee cross-ownership request detail', async ({
    request
  }) => {
    const managerToken = await apiLogin(request, 'manager');
    const employeeRequest = await findManagerRequestByTicket(
      request,
      managerToken,
      currentTicketNo(1)
    );
    const secondaryLogin = await request.post(`${apiBaseURL}/auth/login`, {
      data: {
        identifier: 'employee.secondary',
        password: 'FacilityOS2026!'
      }
    });
    const secondaryBody = (await secondaryLogin.json()) as {
      data: { accessToken: string };
    };
    const crossOwnership = await request.get(
      `${apiBaseURL}/employee/requests/${employeeRequest.id}`,
      {
        headers: authHeaders(secondaryBody.data.accessToken)
      }
    );

    expect(crossOwnership.status()).toBe(404);
  });
});
