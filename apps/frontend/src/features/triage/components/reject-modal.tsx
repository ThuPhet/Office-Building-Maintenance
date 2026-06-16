import { FormEvent, useEffect, useRef, useState } from 'react';

import { useRejectRequest } from '@/features/triage/hooks/use-reject-request';
import { rejectSchema } from '@/features/triage/validation/reject.schema';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Textarea } from '@/shared/ui';

interface RejectModalProps {
  requestId: string;
  ticketNo: string;
  onRejected?: () => void;
}

export function RejectModal({
  onRejected,
  requestId,
  ticketNo
}: RejectModalProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const rejectMutation = useRejectRequest();

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousFocus = document.activeElement as HTMLElement | null;
    const triggerElement = triggerRef.current;
    window.setTimeout(() => textareaRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      (previousFocus ?? triggerElement)?.focus();
    };
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = rejectSchema.safeParse({ reason });

    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.reason?.[0] ?? null);
      return;
    }

    try {
      await rejectMutation.mutateAsync({
        requestId,
        reason: parsed.data.reason
      });
      setReason('');
      setError(null);
      setOpen(false);
      onRejected?.();
    } catch (nextError) {
      setError(resolveRejectError(nextError));
    }
  }

  function closeModal() {
    setOpen(false);
    setError(null);
  }

  const reasonLength = reason.trim().length;

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
        variant="danger"
      >
        Reject Request
      </Button>
      {open ? (
        <div className="dialog-backdrop" role="presentation">
          <form
            aria-labelledby="reject-request-title"
            aria-modal="true"
            className="dialog-panel"
            onSubmit={handleSubmit}
            role="dialog"
          >
            <h2 id="reject-request-title">Reject request</h2>
            <p>Save the rejection reason for {ticketNo}.</p>
            <Textarea
              errorText={error ?? undefined}
              helperText={`${reasonLength}/1000 characters`}
              id={`reject-reason-${requestId}`}
              label="Reason"
              onChange={(event) => {
                setReason(event.target.value);
                setError(null);
              }}
              ref={textareaRef}
              required
              value={reason}
            />
            <div className="dialog-panel__actions">
              <Button onClick={closeModal} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={reasonLength < 5}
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

function resolveRejectError(error: unknown) {
  if (error instanceof ApiClientError) {
    const reasonError = getFieldError(error.details, 'reason');

    return reasonError ?? error.message;
  }

  return error instanceof Error ? error.message : 'Unable to reject request.';
}

function getFieldError(details: unknown, field: string) {
  if (Array.isArray(details)) {
    const match = details.find(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'field' in item &&
        item.field === field
    ) as { messages?: string[] } | undefined;

    return match?.messages?.[0];
  }

  if (
    typeof details === 'object' &&
    details !== null &&
    'field' in details &&
    details.field === field
  ) {
    return field === 'reason' ? 'Reason is invalid.' : undefined;
  }

  return undefined;
}
