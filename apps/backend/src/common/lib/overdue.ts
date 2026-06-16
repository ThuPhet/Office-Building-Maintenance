import { Prisma } from '@prisma/client';

import { REQUEST_STATUS } from '../constants/request-statuses.constant';

export const TERMINAL_STATUS_CODES_FOR_OVERDUE = [
  REQUEST_STATUS.Closed,
  REQUEST_STATUS.Rejected
] as const;

const terminalStatusSet = new Set<string>(TERMINAL_STATUS_CODES_FOR_OVERDUE);

export function overdueWhere(now: Date): Prisma.MaintenanceRequestWhereInput {
  return {
    dueAt: {
      not: null,
      lt: now
    },
    currentStatus: {
      code: {
        notIn: [...TERMINAL_STATUS_CODES_FOR_OVERDUE]
      }
    }
  };
}

export function isOverdue(input: {
  dueAt: Date | null | undefined;
  statusCode: string;
  now: Date;
}) {
  return Boolean(
    input.dueAt &&
      input.dueAt.getTime() < input.now.getTime() &&
      !terminalStatusSet.has(input.statusCode)
  );
}
