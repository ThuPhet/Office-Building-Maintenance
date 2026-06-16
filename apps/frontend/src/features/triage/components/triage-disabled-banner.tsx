import { StatusBadge } from '@/shared/ui/status-badge';
import type { RequestStatusCode } from '@/shared/constants/request-statuses';

interface TriageDisabledBannerProps {
  status: RequestStatusCode;
}

export function TriageDisabledBanner({ status }: TriageDisabledBannerProps) {
  return (
    <div className="triage-disabled-banner">
      <div>
        <strong>Triage is not available</strong>
        <p>This request cannot be triaged in its current state.</p>
      </div>
      <StatusBadge status={status} />
    </div>
  );
}
