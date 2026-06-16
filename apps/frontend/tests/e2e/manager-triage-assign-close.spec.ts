import { expect, test } from '@playwright/test';

import {
  apiLogin,
  currentTicketNo,
  findManagerRequestByTicket,
  loginAs
} from './fixtures/login';

test.describe('manager triage, assignment, closeout', () => {
  test('triages, assigns, reassigns, closes, and reopens seeded requests', async ({
    page,
    request
  }) => {
    const managerToken = await apiLogin(request, 'manager');
    const triageTarget = await findManagerRequestByTicket(
      request,
      managerToken,
      currentTicketNo(3)
    );
    const closeTarget = await findManagerRequestByTicket(
      request,
      managerToken,
      currentTicketNo(10)
    );

    await loginAs(page, 'manager');
    await page.goto(`/manager/requests/${triageTarget.id}`);

    await page.getByLabel('Due date').fill(futureDatetimeLocal());
    await page
      .getByLabel('Triage note')
      .fill('Slice 10 E2E manager triage note.');
    await page.getByRole('button', { name: 'Save triage' }).click();
    await expect(page.getByText('Request moved to In Review.')).toBeVisible();

    await page.locator('#assign-technician').selectOption({ index: 1 });
    await page
      .getByLabel('Assignment note')
      .fill('Slice 10 E2E assignment note.');
    await page.getByRole('button', { name: 'Assign Technician' }).click();
    await expect(page.getByText(/Request assigned to/)).toBeVisible();

    await page.getByRole('button', { name: 'Reassign' }).click();
    await page.locator('#reassign-technician').selectOption({ index: 1 });
    await page.getByLabel('Reason').fill('Balancing workload for the demo.');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Request reassigned.')).toBeVisible();

    await page.goto(`/manager/requests/${closeTarget.id}`);
    await page.getByRole('button', { name: 'Close Request' }).click();
    await page
      .getByLabel('Closing note')
      .fill('Verified repair evidence during Slice 10 E2E.');
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('Request closed.')).toBeVisible();

    await page.getByRole('button', { name: 'Reopen Request' }).click();
    await page
      .getByLabel('Reason')
      .fill('Reopened during final E2E closeout rehearsal.');
    await page.getByRole('dialog').getByRole('button', { name: 'Reopen' }).click();
    await expect(page.getByText('Request reopened for re-triage.')).toBeVisible();
  });
});

function futureDatetimeLocal() {
  const date = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;

  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}
