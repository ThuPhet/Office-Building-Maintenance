import {
  PRIORITY_DEFINITIONS,
  type PriorityCode,
  getPriorityLabel,
  getPriorityVariant
} from '@/shared/constants/priorities';

import { Badge } from '@/shared/ui/badge';

interface PriorityChipProps {
  priority?: PriorityCode;
  code?: string;
  label?: string;
}

export function PriorityChip({ code, label, priority }: PriorityChipProps) {
  const safePriority =
    priority ?? (code && code in PRIORITY_DEFINITIONS ? (code as PriorityCode) : undefined);

  if (!safePriority) {
    return <Badge variant="neutral">{label ?? 'Not set'}</Badge>;
  }

  return (
    <Badge variant={getPriorityVariant(safePriority)}>
      {label ?? getPriorityLabel(safePriority)}
    </Badge>
  );
}
