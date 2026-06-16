import { test } from '@playwright/test';

import { expectNoSeriousOrCriticalA11yViolations } from './fixtures/axe';
import {
  apiLogin,
  currentTicketNo,
  findManagerRequestByTicket,
  findTechnicianTaskByTicket,
  loginAs,
  logout
} from './fixtures/login';

test.describe('a11y smoke', () => {
  test('scans representative auth, employee, manager, and technician screens', async ({
    page,
    request
  }) => {
    await page.goto('/login');
    await expectNoSeriousOrCriticalA11yViolations(page);

    await loginAs(page, 'employee');
    await page.goto('/employee/requests/new');
    await expectNoSeriousOrCriticalA11yViolations(page);

    await logout(page);
    const managerToken = await apiLogin(request, 'manager');
    const managerTarget = await findManagerRequestByTicket(
      request,
      managerToken,
      currentTicketNo(2)
    );
    await loginAs(page, 'manager');
    await page.goto('/manager/dashboard');
    await expectNoSeriousOrCriticalA11yViolations(page);
    await page.goto('/manager/requests');
    await expectNoSeriousOrCriticalA11yViolations(page);
    await page.goto(`/manager/requests/${managerTarget.id}`);
    await expectNoSeriousOrCriticalA11yViolations(page);

    await logout(page);
    const technicianToken = await apiLogin(request, 'technician');
    const technicianTask = await findTechnicianTaskByTicket(
      request,
      technicianToken,
      currentTicketNo(8)
    );
    await loginAs(page, 'technician');
    await page.goto(`/technician/assignments/${technicianTask.id}`);
    await expectNoSeriousOrCriticalA11yViolations(page);
  });
});
