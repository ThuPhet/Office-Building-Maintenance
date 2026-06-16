import { expect, test } from '@playwright/test';

import { loginAs } from './fixtures/login';

test.describe('manager portfolio', () => {
  test('covers dashboard drill-down, all requests, technician profile, reports, and settings', async ({
    page
  }) => {
    await loginAs(page, 'manager');
    await expect(page.getByRole('heading', { name: 'Manager Dashboard' })).toBeVisible();

    await page.getByRole('link', { name: /Overdue \/ SLA Risk/ }).click();
    await expect(page).toHaveURL(/\/manager\/requests/);
    await expect(page.getByRole('heading', { name: 'All Maintenance Requests' })).toBeVisible();

    await page.goto('/manager/technicians');
    await expect(page.getByRole('heading', { name: 'Technicians' })).toBeVisible();
    await page.getByRole('row', { name: /Technician Demo/ }).click();
    await expect(page.getByRole('heading', { name: /Technician Demo/ })).toBeVisible();

    await page.goto('/manager/reports');
    await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
    await page.getByLabel('From').fill('2026-05-01');
    await expect(page.getByText('Category Breakdown')).toBeVisible();

    await page.goto('/manager/settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page.getByText('Settings editing is not available in V1 core')).toBeVisible();
  });
});
