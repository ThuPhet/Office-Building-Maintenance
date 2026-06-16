import {
  getNotificationDeepLink,
  getRequestDetailRouteForRole
} from '../notification-routing';

describe('notification routing', () => {
  it('maps request notifications to the current role detail route', () => {
    expect(getRequestDetailRouteForRole('EMPLOYEE', '100')).toBe(
      '/employee/requests/100'
    );
    expect(getRequestDetailRouteForRole('MANAGER', '100')).toBe(
      '/manager/requests/100'
    );
    expect(getRequestDetailRouteForRole('TECHNICIAN', '100')).toBe(
      '/technician/assignments/100'
    );
  });

  it('returns null when notification has no request target', () => {
    expect(
      getNotificationDeepLink('MANAGER', {
        notificationType: 'ACCOUNT_APPROVED'
      })
    ).toBeNull();
  });
});
