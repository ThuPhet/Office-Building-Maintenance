import type { RoleCode } from '@/shared/constants/roles';

interface NotificationDeepLinkInput {
  notificationType?: string;
  requestId?: string;
}

export function getRequestDetailRouteForRole(
  role: RoleCode,
  requestId: string
) {
  if (role === 'EMPLOYEE') {
    return `/employee/requests/${requestId}`;
  }

  if (role === 'MANAGER') {
    return `/manager/requests/${requestId}`;
  }

  return `/technician/assignments/${requestId}`;
}

export function getNotificationDeepLink(
  role: RoleCode,
  notification: NotificationDeepLinkInput
) {
  if (notification.requestId) {
    return getRequestDetailRouteForRole(role, notification.requestId);
  }

  return null;
}
