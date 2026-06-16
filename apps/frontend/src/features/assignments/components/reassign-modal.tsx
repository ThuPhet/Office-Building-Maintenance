import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Select, Textarea } from '@/shared/ui';
import { useEligibleTechnicians } from '../hooks/use-eligible-technicians';
import { useReassignRequest } from '../hooks/use-reassign-request';
import { reassignSchema } from '../validation/assignment.schema';

interface ReassignModalProps {
  activeTechnicianId: string;
  requestId: string;
  ticketNo: string;
  onReassigned?: () => void;
}

interface ReassignFieldErrors {
  technicianId?: string;
  reason?: string;
  global?: string;
}

export function ReassignModal({
  activeTechnicianId,
  onReassigned,
  requestId,
  ticketNo
}: ReassignModalProps) {
  const eligibleTechniciansQuery = useEligibleTechnicians();
  const reassignMutation = useReassignRequest();
  const [isOpen, setIsOpen] = useState(false);
  const [technicianId, setTechnicianId] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<ReassignFieldErrors>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  const technicianOptions = useMemo(
    () => [
      { label: 'Select technician', value: '' },
      ...(eligibleTechniciansQuery.data ?? [])
        .filter((technician) => technician.id !== activeTechnicianId)
        .map((technician) => ({
          label: `${technician.fullName} (${technician.activeAssignmentCount} active)`,
          value: technician.id
        }))
    ],
    [activeTechnicianId, eligibleTechniciansQuery.data]
  );

  useEffect(() => {
    if (isOpen) {
      reasonRef.current?.focus();
    }
  }, [isOpen]);

  function close() {
    setIsOpen(false);
    setErrors({});
    triggerRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = reassignSchema.safeParse({ technicianId, reason });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        technicianId: fieldErrors.technicianId?.[0],
        reason: fieldErrors.reason?.[0]
      });
      return;
    }

    try {
      await reassignMutation.mutateAsync({
        requestId,
        payload: parsed.data
      });
      setTechnicianId('');
      setReason('');
      close();
      onReassigned?.();
    } catch (nextError) {
      setErrors(resolveReassignErrors(nextError));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        ref={triggerRef}
        type="button"
        variant="secondary"
      >
        Reassign
      </Button>
      {isOpen ? (
        <div
          aria-labelledby="reassign-title"
          aria-modal="true"
          className="dialog-backdrop"
          onKeyDown={handleKeyDown}
          role="dialog"
        >
          <form className="dialog-panel reassign-dialog" onSubmit={handleSubmit}>
            <h2 id="reassign-title">Reassign {ticketNo}</h2>
            <p>Select a new active technician and record the reassignment reason.</p>
            <Select
              errorText={errors.technicianId}
              id="reassign-technician"
              label="New technician"
              onChange={(event) => {
                setTechnicianId(event.target.value);
                setErrors((current) => ({
                  ...current,
                  technicianId: undefined
                }));
              }}
              options={technicianOptions}
              required
              value={technicianId}
            />
            <Textarea
              errorText={errors.reason}
              id="reassign-reason"
              label="Reason"
              maxLength={1000}
              onChange={(event) => {
                setReason(event.target.value);
                setErrors((current) => ({ ...current, reason: undefined }));
              }}
              ref={reasonRef}
              required
              value={reason}
            />
            {errors.global ? <p className="inline-error">{errors.global}</p> : null}
            <div className="dialog-panel__actions">
              <Button onClick={close} type="button" variant="ghost">
                Cancel
              </Button>
              <Button
                disabled={!technicianId || reason.trim().length < 5}
                isLoading={reassignMutation.isPending}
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

function resolveReassignErrors(error: unknown): ReassignFieldErrors {
  if (error instanceof ApiClientError) {
    const technicianId = getFieldError(error.details, 'technicianId');
    const reason = getFieldError(error.details, 'reason');

    return {
      technicianId,
      reason,
      global:
        technicianId || reason
          ? undefined
          : error.message
    };
  }

  return {
    global:
      error instanceof Error ? error.message : 'Unable to reassign request.'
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
