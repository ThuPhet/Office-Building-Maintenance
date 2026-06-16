import {
  type RequestStatusCode,
  getStatusBadgeVariant,
  getStatusLabel
} from '@/shared/constants/request-statuses';

import { Badge } from '@/shared/ui/badge';

interface StatusBadgeProps {
  status: RequestStatusCode;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <Badge variant={getStatusBadgeVariant(status)}>{getStatusLabel(status)}</Badge>;
}
