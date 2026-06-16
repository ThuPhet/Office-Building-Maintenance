import { REQUEST_STATUS, getStatusLabel } from '@/shared/constants/request-statuses';

interface WorkActionDisabledBannerProps {
  status: string;
  evidenceCount: number;
}

export function WorkActionDisabledBanner({
  evidenceCount,
  status
}: WorkActionDisabledBannerProps) {
  const statusLabel = getStatusLabel(status);
  const needsEvidence = status === REQUEST_STATUS.InProgress && evidenceCount === 0;

  return (
    <div className="work-action-disabled-banner">
      <strong>Work actions are limited for this task.</strong>
      <p>
        {needsEvidence
          ? 'Upload at least one technician evidence image before marking this task resolved.'
          : `Current status is ${statusLabel}. Follow the available action from the workflow.`}
      </p>
    </div>
  );
}
