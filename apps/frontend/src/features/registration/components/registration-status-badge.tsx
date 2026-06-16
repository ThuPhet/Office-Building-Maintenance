import type { BadgeVariant } from '@/shared/ui/badge';
import { Badge } from '@/shared/ui/badge';

import type { RegistrationStatus } from '../types/registration.types';

const REGISTRATION_STATUS_DEFINITIONS = {
  PendingApproval: {
    label: 'Pending approval',
    variant: 'warning'
  },
  Approved: {
    label: 'Approved',
    variant: 'success'
  },
  Rejected: {
    label: 'Rejected',
    variant: 'danger'
  }
} as const satisfies Record<
  RegistrationStatus,
  { label: string; variant: BadgeVariant }
>;

interface RegistrationStatusBadgeProps {
  status: RegistrationStatus;
}

export function RegistrationStatusBadge({
  status
}: RegistrationStatusBadgeProps) {
  const definition = REGISTRATION_STATUS_DEFINITIONS[status];

  return <Badge variant={definition.variant}>{definition.label}</Badge>;
}
