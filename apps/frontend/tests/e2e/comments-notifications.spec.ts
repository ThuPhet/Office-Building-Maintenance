import { expect, test } from '@playwright/test';

import {
  apiLogin,
  currentTicketNo,
  findManagerRequestByTicket,
  loginAs,
  logout
} from './fixtures/login';

test.describe('comments and notifications', () => {
  test('posts a cross-role comment and exercises notification read/deep-link flows', async ({
    page,
    request
  }) => {
    const managerToken = await apiLogin(request, 'manager');
    const target = await findManagerRequestByTicket(
      request,
      managerToken,
      currentTicketNo(2)
    );
    const comment = `Cross-role E2E comment ${Date.now().toString(36)}`;

    await loginAs(page, 'employee');
    await page.goto(`/employee/requests/${target.id}`);
    await page.getByLabel('Comment').fill(comment);
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText(comment)).toBeVisible();

    await logout(page);
    await loginAs(page, 'manager');
    await page.goto(`/manager/requests/${target.id}`);
    await expect(page.getByText(comment)).toBeVisible();

    await logout(page);
    await loginAs(page, 'technician');
    await page.getByLabel(/Notifications,/).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.getByRole('button', { name: /New task assigned|New comment|Task/ }).first().click();
    await expect(page).toHaveURL(/\/technician\/assignments\/\d+$/);

    await page.goto('/technician/notifications');
    await expect(page.getByRole('heading', { name: 'Notifications Center' })).toBeVisible();
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByText('0 unread updates')).toBeVisible();
  });
});
