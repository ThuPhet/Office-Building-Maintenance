import { ErrorState } from '@/shared/ui/error-state';

export function ForbiddenPage() {
  return (
    <ErrorState
      title="403 - Forbidden"
      description="This route exists now so role-based guards can redirect to it in Slice 2."
    />
  );
}
