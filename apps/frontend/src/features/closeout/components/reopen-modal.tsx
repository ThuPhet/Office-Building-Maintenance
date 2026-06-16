import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';

import {
  REQUEST_STATUS,
  type RequestStatusCode
} from '@/shared/constants/request-statuses';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Textarea } from '@/shared/ui';
import { useReopenRequest } from '../hooks/use-reopen-request';
import { reopenRequestSchema } from '../validation/closeout.schema';

interface ReopenModalProps {
  currentStatus: RequestStatusCode;
  requestId: string;
  ticketNo: string;
  onReopened?: (message: string) => void;
}

export function ReopenModal({
  currentStatus,
  onReopened,
  requestId,
  ticketNo
}: ReopenModalProps) {
  const reopenMutation = useReopenRequest();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [globalError, setGlobalError] = useState<string | undefined>();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousFocus = document.activeElement as HTMLElement | null;
    const triggerElement = triggerRef.current;
    window.setTimeout(() => textareaRef.current?.focus(), 0);

    return () => {
      (previousFocus ?? triggerElement)?.focus();
    };
  }, [open]);

  function closeModal() {
    setOpen(false);
    setFieldError(undefined);
    setGlobalError(undefined);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = reopenRequestSchema.safeParse({ reason });

    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.reason?.[0]);
      return;
    }

    try {
      await reopenMutation.mutateAsync({
        requestId,
        payload: parsed.data
      });
      setReason('');
      closeModal();
      onReopened?.(
        currentStatus === REQUEST_STATUS.Resolved
          ? 'Request reopened to In Progress.'
          : 'Request reopened for re-triage.'
      );
    } catch (nextError) {
      setGlobalError(resolveReopenError(nextError));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  }

  function handleReasonChange(value: string) {
    setReason(value);
    setGlobalError(undefined);

    const trimmedLength = value.trim().length;
    if (trimmedLength > 0 && trimmedLength < 5) {
      setFieldError('Reason must be at least 5 characters.');
    } else if (trimmedLength > 1000) {
      setFieldError('Reason must be 1000 characters or fewer.');
    } else {
      setFieldError(undefined);
    }
  }

  const reasonLength = reason.trim().length;
  const title =
    currentStatus === REQUEST_STATUS.Resolved
      ? 'Reopen for additional work'
      : 'Reopen for re-triage';

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
        variant="secondary"
      >
        Reopen Request
      </Button>
      {open ? (
        <div
          aria-labelledby="reopen-request-title"
          aria-modal="true"
          className="dialog-backdrop"
          onKeyDown={handleKeyDown}
          role="dialog"
        >
          <form className="dialog-panel closeout-dialog" onSubmit={handleSubmit}>
            <h2 id="reopen-request-title">{title}</h2>
            <p>Save the reason for reopening {ticketNo}.</p>
            {globalError ? (
              <div className="work-action-warning">{globalError}</div>
            ) : null}
            <Textarea
              errorText={fieldError}
              helperText={`${reasonLength}/1000 characters`}
              id={`reopen-reason-${requestId}`}
              label="Reason"
              maxLength={1000}
              onChange={(event) => handleReasonChange(event.target.value)}
              ref={textareaRef}
              required
              value={reason}
            />
            <div className="dialog-panel__actions">
              <Button onClick={closeModal} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={reasonLength < 5 || Boolean(fieldError)}
                isLoading={reopenMutation.isPending}
                type="submit"
              >
                Reopen
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

function resolveReopenError(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.code === 'REQUEST_NOT_REOPENABLE') {
      return 'Request status changed. Refresh and try again.';
    }

    const reason = getFieldError(error.details, 'reason');
    return reason ?? error.message;
  }

  return error instanceof Error ? error.message : 'Unable to reopen request.';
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

  return undefined;
}
