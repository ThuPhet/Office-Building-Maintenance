import { useState } from 'react';

import { useApproveRegistration } from '@/features/registration/hooks/use-approve-registration';
import { Button, ConfirmDialog } from '@/shared/ui';

interface ApproveActionProps {
  id: string;
  username: string;
}

export function ApproveAction({ id, username }: ApproveActionProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const approveMutation = useApproveRegistration();

  async function handleConfirm() {
    setError(null);

    try {
      await approveMutation.mutateAsync(id);
      setOpen(false);
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : 'Unable to approve registration request.'
      );
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button" variant="secondary">
        Approve
      </Button>
      {error ? (
        <span className="inline-error" role="alert">
          {error}
        </span>
      ) : null}
      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel="Approve"
        description={`Create an active account for ${username}.`}
        isLoading={approveMutation.isPending}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        open={open}
        title="Approve registration request"
      />
    </>
  );
}
