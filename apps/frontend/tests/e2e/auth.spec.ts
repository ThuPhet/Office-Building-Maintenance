import { expect, test } from '@playwright/test';

import { loginAs, logout } from './fixtures/login';

test.describe('auth smoke', () => {
  test('logs in all three demo roles', async ({ page }) => {
    for (const role of ['employee', 'manager', 'technician'] as const) {
      await loginAs(page, role);
      await logout(page);
    }
  });

  test('submits a public registration request and logs out an active session', async ({
    page
  }) => {
    const suffix = Date.now().toString(36);

    await page.goto('/register-request');
    await page.getByLabel('Full name').fill('E2E Registration Candidate');
    await page.getByLabel('Username').fill(`e2e.candidate.${suffix}`);
    await page
      .getByLabel('Email')
      .fill(`e2e.candidate.${suffix}@facilityos.local`);
    await page.getByLabel('Password').fill('CandidatePass2026!');
    await page.getByLabel('Phone').fill('0900000999');
    await page.getByLabel('Department').fill('Facilities');
    await page.getByLabel('Requested role').selectOption('EMPLOYEE');
    await page.getByRole('button', { name: 'Submit request' }).click();

    await expect(
      page.getByRole('heading', { name: 'Account request submitted' })
    ).toBeVisible();
    await expect(page.getByText('Status: PendingApproval')).toBeVisible();

    await loginAs(page, 'employee');
    await logout(page);
  });
});
