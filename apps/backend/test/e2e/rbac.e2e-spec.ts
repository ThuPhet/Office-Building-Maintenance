import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { Roles } from '../../src/common/decorators/roles.decorator';
import { RolesGuard } from '../../src/common/guards/roles.guard';
import type { AuthenticatedUser } from '../../src/common/types/authenticated-user';

class RbacTestController {
  @Roles('MANAGER')
  managerOnly() {
    return true;
  }
}

function createExecutionContext(user: AuthenticatedUser): ExecutionContext {
  return {
    getClass: () => RbacTestController,
    getHandler: () => RbacTestController.prototype.managerOnly,
    switchToHttp: () => ({
      getRequest: () => ({ user })
    })
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows manager access to manager-only handlers', () => {
    expect(
      guard.canActivate(
        createExecutionContext({
          userId: '3',
          username: 'manager.demo',
          role: 'MANAGER'
        })
      )
    ).toBe(true);
  });

  it.each(['EMPLOYEE', 'TECHNICIAN'] as const)(
    'rejects %s access to manager-only handlers',
    (role) => {
      expect(() =>
        guard.canActivate(
          createExecutionContext({
            userId: '1',
            username: `${role.toLowerCase()}.demo`,
            role
          })
        )
      ).toThrow(ForbiddenException);
    }
  );
});
