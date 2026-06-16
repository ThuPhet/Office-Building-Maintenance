import { useLogout } from '@/features/auth/hooks/use-logout';
import { Button } from '@/shared/ui';

export function LogoutButton() {
  const logoutMutation = useLogout();

  return (
    <Button
      isLoading={logoutMutation.isPending}
      onClick={() => logoutMutation.mutate()}
      type="button"
      variant="ghost"
    >
      Sign out
    </Button>
  );
}
