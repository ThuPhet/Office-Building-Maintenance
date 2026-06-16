import { FormEvent, useMemo, useState } from 'react';

import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Select, Textarea } from '@/shared/ui';
import { useAssignRequest } from '../hooks/use-assign-request';
import { useEligibleTechnicians } from '../hooks/use-eligible-technicians';
import { assignSchema } from '../validation/assignment.schema';
import { AssignmentDisabledBanner } from './assignment-disabled-banner';

interface AssignPanelProps {
  request: ManagerRequestDetail;
  onAssigned?: (technicianName: string) => void;
}

interface AssignmentFieldErrors {
  technicianId?: string;
  assignmentNote?: string;
  global?: string;
}

export function AssignPanel({ onAssigned, request }: AssignPanelProps) {
  const eligibleTechniciansQuery = useEligibleTechnicians();
  const assignMutation = useAssignRequest();
  const [technicianId, setTechnicianId] = useState('');
  const [assignmentNote, setAssignmentNote] = useState('');
  const [errors, setErrors] = useState<AssignmentFieldErrors>({});

  const technicianOptions = useMemo(
    () => [
      { label: 'Select technician', value: '' },
      ...(eligibleTechniciansQuery.data ?? []).map((technician) => ({
        label: `${technician.fullName} (${technician.activeAssignmentCount} active)`,
        value: technician.id
      }))
    ],
    [eligibleTechniciansQuery.data]
  );

  if (!request.permissions.canAssign) {
    return (
      <AssignmentDisabledBanner
        hasActiveAssignment={Boolean(request.activeAssignment)}
        status={request.status}
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = assignSchema.safeParse({
      technicianId,
      assignmentNote: assignmentNote.trim() || undefined
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        technicianId: fieldErrors.technicianId?.[0],
        assignmentNote: fieldErrors.assignmentNote?.[0]
      });
      return;
    }

    try {
      await assignMutation.mutateAsync({
        requestId: request.id,
        payload: parsed.data
      });
      const selectedTechnician = eligibleTechniciansQuery.data?.find(
        (technician) => technician.id === String(parsed.data.technicianId)
      );
      setErrors({});
      setAssignmentNote('');
      setTechnicianId('');
      onAssigned?.(selectedTechnician?.fullName ?? 'technician');
    } catch (nextError) {
      setErrors(resolveAssignmentErrors(nextError));
    }
  }

  return (
    <form className="assign-panel" onSubmit={handleSubmit}>
      <div className="form-grid form-grid--two">
        <Select
          errorText={errors.technicianId}
          helperText="Sorted by active workload."
          id="assign-technician"
          label="Assign Technician"
          onChange={(event) => {
            setTechnicianId(event.target.value);
            setErrors((current) => ({ ...current, technicianId: undefined }));
          }}
          options={technicianOptions}
          required
          value={technicianId}
        />
        <Textarea
          errorText={errors.assignmentNote}
          id="assign-note"
          label="Assignment note"
          maxLength={500}
          onChange={(event) => {
            setAssignmentNote(event.target.value);
            setErrors((current) => ({
              ...current,
              assignmentNote: undefined
            }));
          }}
          value={assignmentNote}
        />
      </div>
      {errors.global ? <p className="inline-error">{errors.global}</p> : null}
      <div className="assign-panel__actions">
        <Button
          disabled={eligibleTechniciansQuery.isLoading || !technicianId}
          isLoading={assignMutation.isPending}
          type="submit"
        >
          Assign Technician
        </Button>
      </div>
    </form>
  );
}

function resolveAssignmentErrors(error: unknown): AssignmentFieldErrors {
  if (error instanceof ApiClientError) {
    const technicianId = getFieldError(error.details, 'technicianId');
    const assignmentNote = getFieldError(error.details, 'assignmentNote');

    return {
      technicianId,
      assignmentNote,
      global:
        technicianId || assignmentNote
          ? undefined
          : error.message
    };
  }

  return {
    global:
      error instanceof Error ? error.message : 'Unable to assign technician.'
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
