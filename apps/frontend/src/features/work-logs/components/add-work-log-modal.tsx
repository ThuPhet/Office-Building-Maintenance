import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState
} from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Input, Textarea } from '@/shared/ui';
import { useAddWorkLog } from '../hooks/use-add-work-log';
import type { WorkStatusTransition } from '../types/work-log.types';
import { addWorkLogSchema } from '../validation/work-log.schema';

type WorkLogMode = 'start' | 'hold' | 'resume' | 'log';

interface AddWorkLogModalProps {
  mode: WorkLogMode;
  requestId: string;
  ticketNo: string;
  onSaved?: (message: string) => void;
}

interface WorkLogFieldErrors {
  logNote?: string;
  timeSpentMinutes?: string;
  global?: string;
}

const modeConfig: Record<
  WorkLogMode,
  {
    buttonLabel: string;
    title: string;
    description: string;
    noteLabel: string;
    transition?: WorkStatusTransition;
    successMessage: string;
  }
> = {
  start: {
    buttonLabel: 'Start Work',
    title: 'Start work',
    description: 'Record the first technician note before moving this task to In Progress.',
    noteLabel: 'Start note',
    transition: 'START_WORK',
    successMessage: 'Task moved to In Progress.'
  },
  hold: {
    buttonLabel: 'Put On Hold',
    title: 'Put task on hold',
    description: 'Record the hold reason before pausing technician work.',
    noteLabel: 'Hold reason',
    transition: 'PUT_ON_HOLD',
    successMessage: 'Task moved to On Hold.'
  },
  resume: {
    buttonLabel: 'Resume Work',
    title: 'Resume work',
    description: 'Record a resume note before moving this task back to In Progress.',
    noteLabel: 'Resume note',
    transition: 'RESUME_WORK',
    successMessage: 'Task moved back to In Progress.'
  },
  log: {
    buttonLabel: 'Add Work Log',
    title: 'Add work log',
    description: 'Add a technician note without changing the current status.',
    noteLabel: 'Work note',
    successMessage: 'Work log added.'
  }
};

export function AddWorkLogModal({
  mode,
  onSaved,
  requestId,
  ticketNo
}: AddWorkLogModalProps) {
  const config = modeConfig[mode];
  const addWorkLogMutation = useAddWorkLog();
  const [open, setOpen] = useState(false);
  const [logNote, setLogNote] = useState('');
  const [timeSpentMinutes, setTimeSpentMinutes] = useState('');
  const [errors, setErrors] = useState<WorkLogFieldErrors>({});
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
    setErrors({});
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = addWorkLogSchema.safeParse({
      logNote,
      statusTransition: config.transition,
      timeSpentMinutes
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        logNote: fieldErrors.logNote?.[0],
        timeSpentMinutes: fieldErrors.timeSpentMinutes?.[0]
      });
      return;
    }

    try {
      await addWorkLogMutation.mutateAsync({
        requestId,
        payload: {
          logNote: parsed.data.logNote,
          statusTransition: parsed.data.statusTransition,
          timeSpentMinutes: parsed.data.timeSpentMinutes
        }
      });
      setLogNote('');
      setTimeSpentMinutes('');
      closeModal();
      onSaved?.(config.successMessage);
    } catch (nextError) {
      setErrors(resolveWorkLogErrors(nextError));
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
      <Button
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
        variant={mode === 'hold' ? 'secondary' : 'primary'}
      >
        {config.buttonLabel}
      </Button>
      {open ? (
        <div
          aria-labelledby={`work-log-title-${mode}`}
          aria-modal="true"
          className="dialog-backdrop"
          onKeyDown={handleKeyDown}
          role="dialog"
        >
          <form className="dialog-panel work-log-dialog" onSubmit={handleSubmit}>
            <h2 id={`work-log-title-${mode}`}>{config.title}</h2>
            <p>
              {config.description} Ticket {ticketNo}.
            </p>
            <Textarea
              errorText={errors.logNote}
              id={`work-log-note-${mode}`}
              label={config.noteLabel}
              maxLength={1000}
              onChange={(event) => {
                setLogNote(event.target.value);
                setErrors((current) => ({ ...current, logNote: undefined }));
              }}
              ref={textareaRef}
              required
              value={logNote}
            />
            <Input
              errorText={errors.timeSpentMinutes}
              id={`work-log-minutes-${mode}`}
              label="Time spent (minutes)"
              min={0}
              max={1440}
              onChange={(event) => {
                setTimeSpentMinutes(event.target.value);
                setErrors((current) => ({
                  ...current,
                  timeSpentMinutes: undefined
                }));
              }}
              type="number"
              value={timeSpentMinutes}
            />
            {errors.global ? <p className="inline-error">{errors.global}</p> : null}
            <div className="dialog-panel__actions">
              <Button onClick={closeModal} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={logNote.trim().length < 5}
                isLoading={addWorkLogMutation.isPending}
                type="submit"
              >
                Save
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}

function resolveWorkLogErrors(error: unknown): WorkLogFieldErrors {
  if (error instanceof ApiClientError) {
    const logNote = getFieldError(error.details, 'logNote');
    const timeSpentMinutes = getFieldError(error.details, 'timeSpentMinutes');

    return {
      logNote,
      timeSpentMinutes,
      global: logNote || timeSpentMinutes ? undefined : error.message
    };
  }

  return {
    global: error instanceof Error ? error.message : 'Unable to save work log.'
  };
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
