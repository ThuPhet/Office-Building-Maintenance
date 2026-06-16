import { expect, test } from '@playwright/test';

import { samplePngFile } from './fixtures/files';
import {
  apiLogin,
  currentTicketNo,
  findTechnicianTaskByTicket,
  loginAs
} from './fixtures/login';

test.describe('technician execution flow', () => {
  test('starts work, adds a log, uploads evidence, and resolves a task', async ({
    page,
    request
  }) => {
    const technicianToken = await apiLogin(request, 'technician');
    const task = await findTechnicianTaskByTicket(
      request,
      technicianToken,
      currentTicketNo(6)
    );

    await loginAs(page, 'technician');
    await page.goto(`/technician/assignments/${task.id}`);

    await page.getByRole('button', { name: 'Start Work' }).click();
    await page.getByLabel('Start note').fill('Started Slice 10 E2E diagnostics.');
    await page.getByLabel('Time spent (minutes)').fill('15');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Task moved to In Progress.')).toBeVisible();

    await page.getByRole('button', { name: 'Add Work Log' }).click();
    await page.getByLabel('Work note').fill('Added final E2E verification log.');
    await page.getByLabel('Time spent (minutes)').fill('20');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Work log added.')).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles([
      samplePngFile('technician-evidence.png')
    ]);
    await page.getByRole('button', { name: 'Upload Evidence' }).click();
    await expect(page.getByText('Evidence uploaded.')).toBeVisible();

    await page.getByRole('button', { name: 'Mark as Resolved' }).click();
    await page
      .getByLabel('Completion note')
      .fill('Resolved after completing Slice 10 E2E verification.');
    await page.getByRole('dialog').getByRole('button', { name: 'Resolve' }).click();
    await expect(page.getByText('Task marked as resolved.')).toBeVisible();
  });
});
