import { FormEvent, useState } from 'react';

import { useRejectRegistration } from '@/features/registration/hooks/use-reject-registration';
import { Button, Textarea } from '@/shared/ui';

interface RejectModalProps {
  id: string;
  username: string;
}

export function RejectModal({ id, username }: RejectModalProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const rejectMutation = useRejectRegistration();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedReason = reason.trim();

    if (trimmedReason.length < 10) {
      setError('Reason must be at least 10 characters.');
      return;
    }

    try {
      await rejectMutation.mutateAsync({ id, reason: trimmedReason });
      setReason('');
      setOpen(false);
      setError(null);
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : 'Unable to reject registration request.'
      );
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} type="button" variant="danger">
        Reject
      </Button>
      {open ? (
        <div className="dialog-backdrop" role="presentation">
          <form
            aria-labelledby="reject-registration-title"
            aria-modal="true"
            className="dialog-panel"
            onSubmit={handleSubmit}
            role="dialog"
          >
            <h2 id="reject-registration-title">Reject registration request</h2>
            <p>Save a review reason for {username}.</p>
            <Textarea
              errorText={error ?? undefined}
              id={`reject-reason-${id}`}
              label="Reason"
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
              required
              value={reason}
            />
            <div className="dialog-panel__actions">
              <Button
                onClick={() => {
                  setOpen(false);
                  setError(null);
                }}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
              <Button
                isLoading={rejectMutation.isPending}
                type="submit"
                variant="danger"
              >
                Reject
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
