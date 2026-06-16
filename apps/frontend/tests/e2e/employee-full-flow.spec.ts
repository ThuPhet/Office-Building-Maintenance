import { expect, test, type Page } from '@playwright/test';

import { samplePngFile } from './fixtures/files';
import { loginAs } from './fixtures/login';

test.describe('employee full request flow', () => {
  test('covers list, submit without files, submit with three files, detail, timeline, and comment', async ({
    page
  }) => {
    const suffix = Date.now().toString(36);

    await loginAs(page, 'employee');
    await expect(page.getByRole('heading', { name: 'My Requests' })).toBeVisible();

    await page.goto('/employee/requests/new');
    await submitRequest(page, `No-file E2E request ${suffix}`, false);
    await expect(page).toHaveURL(/\/employee\/requests\/\d+$/);
    await expect(page.getByText(/Request submitted with ticket/)).toBeVisible();
    await expect(page.getByText('status history', { exact: false })).toBeVisible();

    await page.goto('/employee/requests/new');
    await submitRequest(page, `Three-file E2E request ${suffix}`, true);
    await expect(page).toHaveURL(/\/employee\/requests\/\d+$/);
    await expect(page.getByText(`Three-file E2E request ${suffix}`)).toBeVisible();

    const comment = `Employee E2E comment ${suffix}`;
    await page.getByLabel('Comment').fill(comment);
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText(comment)).toBeVisible();
  });
});

async function submitRequest(page: Page, title: string, withFiles: boolean) {
  await page.getByLabel('Request title / error summary *').fill(title);
  await page.locator('#request-location').selectOption({ index: 1 });
  await page.locator('#request-category').selectOption({ index: 1 });
  await page.locator('#request-priority').selectOption({ index: 1 });
  await page
    .getByLabel('Detailed description of condition')
    .fill(`${title} created by the Slice 10 E2E suite.`);

  if (withFiles) {
    await page.locator('input[type="file"]').setInputFiles([
      samplePngFile('before.png'),
      samplePngFile('during.png'),
      samplePngFile('after.png')
    ]);
  }

  await page.getByRole('button', { name: 'Submit request to management' }).click();
}
