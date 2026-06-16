import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Textarea } from '@/shared/ui';
import { useCloseRequest } from '../hooks/use-close-request';
import { closeRequestSchema } from '../validation/closeout.schema';

interface CloseModalProps {
  requestId: string;
  ticketNo: string;
  onClosed?: () => void;
}

export function CloseModal({ onClosed, requestId, ticketNo }: CloseModalProps) {
  const closeMutation = useCloseRequest();
  const [open, setOpen] = useState(false);
  const [closingNote, setClosingNote] = useState('');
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
    const parsed = closeRequestSchema.safeParse({ closingNote });

    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.closingNote?.[0]);
      return;
    }

    try {
      await closeMutation.mutateAsync({
        requestId,
        payload: parsed.data
      });
      setClosingNote('');
      closeModal();
      onClosed?.();
    } catch (nextError) {
      setGlobalError(resolveCloseError(nextError));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  }

  const noteLength = closingNote.trim().length;

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
        variant="danger"
      >
        Close Request
      </Button>
      {open ? (
        <div
          aria-labelledby="close-request-title"
          aria-modal="true"
          className="dialog-backdrop"
          onKeyDown={handleKeyDown}
          role="dialog"
        >
          <form className="dialog-panel closeout-dialog" onSubmit={handleSubmit}>
            <h2 id="close-request-title">Close {ticketNo}</h2>
            <p>Record the final verification note before closing this request.</p>
            {globalError ? (
              <div className="work-action-warning">{globalError}</div>
            ) : null}
            <Textarea
              errorText={fieldError}
              helperText={`${noteLength}/1000 characters. Optional.`}
              id={`close-note-${requestId}`}
              label="Closing note"
              maxLength={1000}
              onChange={(event) => {
                setClosingNote(event.target.value);
                setFieldError(undefined);
                setGlobalError(undefined);
              }}
              ref={textareaRef}
              value={closingNote}
            />
            <div className="dialog-panel__actions">
              <Button onClick={closeModal} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                isLoading={closeMutation.isPending}
                type="submit"
                variant="danger"
              >
                Close
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

function resolveCloseError(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.code === 'REQUEST_NOT_CLOSABLE') {
      return 'Request status changed. Refresh and try again.';
    }

    const closingNote = getFieldError(error.details, 'closingNote');
    return closingNote ?? error.message;
  }

  return error instanceof Error ? error.message : 'Unable to close request.';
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
