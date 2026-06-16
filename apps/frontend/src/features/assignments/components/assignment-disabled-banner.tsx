import {
  REQUEST_STATUS,
  getStatusLabel,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';

interface AssignmentDisabledBannerProps {
  status: RequestStatusCode;
  hasActiveAssignment: boolean;
}

export function AssignmentDisabledBanner({
  hasActiveAssignment,
  status
}: AssignmentDisabledBannerProps) {
  const message = hasActiveAssignment
    ? 'This request already has an active technician assignment.'
    : status === REQUEST_STATUS.Submitted
      ? 'Triage is required before a technician can be assigned.'
      : `Assignment is not available while the request is ${getStatusLabel(status)}.`;

  return (
    <div className="assignment-disabled-banner">
      <strong>Assignment unavailable</strong>
      <p>{message}</p>
    </div>
  );
}
