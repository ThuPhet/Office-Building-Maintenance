import { ErrorState } from '@/shared/ui/error-state';

export function ServerErrorPage() {
  return (
    <ErrorState
      title="500 - Server error"
      description="This placeholder route is available for future global error routing."
    />
  );
}
