import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Textarea } from '@/shared/ui';
import { useResolveTask } from '../hooks/use-resolve-task';
import { resolveTaskSchema } from '../validation/work-log.schema';

interface ResolveModalProps {
  requestId: string;
  ticketNo: string;
  onResolved?: () => void;
}

export function ResolveModal({
  onResolved,
  requestId,
  ticketNo
}: ResolveModalProps) {
  const resolveMutation = useResolveTask();
  const [open, setOpen] = useState(false);
  const [completionNote, setCompletionNote] = useState('');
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
    const parsed = resolveTaskSchema.safeParse({ completionNote });

    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.completionNote?.[0]);
      return;
    }

    try {
      await resolveMutation.mutateAsync({
        requestId,
        payload: parsed.data
      });
      setCompletionNote('');
      closeModal();
      onResolved?.();
    } catch (nextError) {
      setGlobalError(resolveErrorMessage(nextError));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} ref={triggerRef} type="button">
        Mark as Resolved
      </Button>
      {open ? (
        <div
          aria-labelledby="resolve-task-title"
          aria-modal="true"
          className="dialog-backdrop"
          onKeyDown={handleKeyDown}
          role="dialog"
        >
          <form className="dialog-panel resolve-dialog" onSubmit={handleSubmit}>
            <h2 id="resolve-task-title">Resolve {ticketNo}</h2>
            <p>Completion evidence is required before this task can be resolved.</p>
            {globalError ? (
              <div className="work-action-warning">{globalError}</div>
            ) : null}
            <Textarea
              errorText={fieldError}
              helperText={`${completionNote.trim().length}/2000 characters`}
              id="resolve-completion-note"
              label="Completion note"
              maxLength={2000}
              onChange={(event) => {
                setCompletionNote(event.target.value);
                setFieldError(undefined);
                setGlobalError(undefined);
              }}
              ref={textareaRef}
              required
              value={completionNote}
            />
            <div className="dialog-panel__actions">
              <Button onClick={closeModal} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={completionNote.trim().length < 5}
                isLoading={resolveMutation.isPending}
                type="submit"
              >
                Resolve
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

function resolveErrorMessage(error: unknown) {
  if (error instanceof ApiClientError) {
    if (error.code === 'RESOLVE_REQUIRES_EVIDENCE') {
      return 'Upload technician evidence before marking this task resolved.';
    }

    const completionNote = getFieldError(error.details, 'completionNote');
    return completionNote ?? error.message;
  }

  return error instanceof Error ? error.message : 'Unable to resolve task.';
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
