import type { TechnicianWorkloadBand } from '@/features/technicians/types/technician.types';
import { Badge } from '@/shared/ui/badge';

const workloadLabels: Record<TechnicianWorkloadBand, string> = {
  idle: 'Idle',
  balanced: 'Balanced',
  busy: 'Busy',
  overloaded: 'Overloaded'
};

export function WorkloadBadge({ band }: { band: TechnicianWorkloadBand }) {
  const variant =
    band === 'overloaded' ? 'danger' : band === 'busy' ? 'warning' : 'neutral';

  return <Badge variant={variant}>{workloadLabels[band]}</Badge>;
}
