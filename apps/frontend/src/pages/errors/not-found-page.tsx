import { ErrorState } from '@/shared/ui/error-state';

export function NotFoundPage() {
  return (
    <ErrorState
      title="404 - Page not found"
      description="The requested route does not exist in the current Slice 1 shell."
    />
  );
}
