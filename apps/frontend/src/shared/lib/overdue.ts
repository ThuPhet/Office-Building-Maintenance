import { REQUEST_STATUS } from '@/shared/constants/request-statuses';

export const TERMINAL_STATUS_CODES_FOR_OVERDUE = [
  REQUEST_STATUS.Closed,
  REQUEST_STATUS.Rejected
] as const;

const terminalStatusSet = new Set<string>(TERMINAL_STATUS_CODES_FOR_OVERDUE);

export function isOverdue(input: {
  dueAt?: string | Date | null;
  statusCode: string;
  now: string | Date;
}) {
  if (!input.dueAt) {
    return false;
  }

  const dueAt =
    input.dueAt instanceof Date ? input.dueAt : new Date(input.dueAt);
  const now = input.now instanceof Date ? input.now : new Date(input.now);

  return dueAt.getTime() < now.getTime() && !terminalStatusSet.has(input.statusCode);
}
