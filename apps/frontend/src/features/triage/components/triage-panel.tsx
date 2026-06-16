import { FormEvent, useMemo, useState } from 'react';

import { useCategories } from '@/features/master-data/hooks/use-categories';
import { usePriorities } from '@/features/master-data/hooks/use-priorities';
import type { ManagerRequestDetail } from '@/features/requests/types/request.types';
import { useTriageRequest } from '@/features/triage/hooks/use-triage-request';
import { triageSchema } from '@/features/triage/validation/triage.schema';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Input, Select, Textarea } from '@/shared/ui';
import { TriageDisabledBanner } from './triage-disabled-banner';

interface TriagePanelProps {
  request: ManagerRequestDetail;
  onTriaged?: () => void;
}

interface TriageFieldErrors {
  categoryId?: string;
  priorityId?: string;
  dueAt?: string;
  note?: string;
  global?: string;
}

export function TriagePanel({ onTriaged, request }: TriagePanelProps) {
  const categoriesQuery = useCategories();
  const prioritiesQuery = usePriorities();
  const triageMutation = useTriageRequest();
  const [categoryId, setCategoryId] = useState(
    request.category?.id ?? request.reportedCategory?.id ?? ''
  );
  const [priorityId, setPriorityId] = useState(
    request.priority?.id ?? request.reportedPriority?.id ?? ''
  );
  const [dueAt, setDueAt] = useState(toDatetimeLocalValue(request.dueAt));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<TriageFieldErrors>({});

  const categoryOptions = useMemo(
    () => [
      { label: 'Select category', value: '' },
      ...(categoriesQuery.data ?? []).map((category) => ({
        label: category.name,
        value: category.id
      }))
    ],
    [categoriesQuery.data]
  );
  const priorityOptions = useMemo(
    () => [
      { label: 'Select priority', value: '' },
      ...(prioritiesQuery.data ?? []).map((priority) => ({
        label: priority.name,
        value: priority.id
      }))
    ],
    [prioritiesQuery.data]
  );

  if (!request.permissions.canTriage) {
    return <TriageDisabledBanner status={request.status} />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = triageSchema.safeParse({
      categoryId,
      priorityId,
      dueAt,
      note: note.trim() || undefined
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        categoryId: fieldErrors.categoryId?.[0],
        priorityId: fieldErrors.priorityId?.[0],
        dueAt: fieldErrors.dueAt?.[0],
        note: fieldErrors.note?.[0]
      });
      return;
    }

    try {
      await triageMutation.mutateAsync({
        requestId: request.id,
        payload: {
          categoryId: parsed.data.categoryId,
          priorityId: parsed.data.priorityId,
          dueAt: new Date(parsed.data.dueAt).toISOString(),
          note: parsed.data.note?.trim() || undefined
        }
      });
      setErrors({});
      onTriaged?.();
    } catch (nextError) {
      setErrors(resolveTriageErrors(nextError));
    }
  }

  return (
    <form className="triage-panel" onSubmit={handleSubmit}>
      <div className="form-grid form-grid--two">
        <Select
          errorText={errors.categoryId}
          id="triage-category"
          label="Category"
          onChange={(event) => {
            setCategoryId(event.target.value);
            setErrors((current) => ({ ...current, categoryId: undefined }));
          }}
          options={categoryOptions}
          required
          value={categoryId}
        />
        <Select
          errorText={errors.priorityId}
          id="triage-priority"
          label="Priority"
          onChange={(event) => {
            setPriorityId(event.target.value);
            setErrors((current) => ({ ...current, priorityId: undefined }));
          }}
          options={priorityOptions}
          required
          value={priorityId}
        />
        <Input
          errorText={errors.dueAt}
          id="triage-due-at"
          label="Due date"
          onChange={(event) => {
            setDueAt(event.target.value);
            setErrors((current) => ({ ...current, dueAt: undefined }));
          }}
          required
          type="datetime-local"
          value={dueAt}
        />
        <Textarea
          errorText={errors.note}
          id="triage-note"
          label="Triage note"
          onChange={(event) => {
            setNote(event.target.value);
            setErrors((current) => ({ ...current, note: undefined }));
          }}
          value={note}
        />
      </div>
      {errors.global ? <p className="inline-error">{errors.global}</p> : null}
      <div className="triage-panel__actions">
        <Button
          disabled={
            categoriesQuery.isLoading ||
            prioritiesQuery.isLoading ||
            !categoryId ||
            !priorityId ||
            !dueAt
          }
          isLoading={triageMutation.isPending}
          type="submit"
        >
          Save triage
        </Button>
      </div>
    </form>
  );
}

function toDatetimeLocalValue(value?: string) {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return '';
  }

  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function resolveTriageErrors(error: unknown): TriageFieldErrors {
  if (error instanceof ApiClientError) {
    const categoryId = getFieldError(error.details, 'categoryId');
    const priorityId = getFieldError(error.details, 'priorityId');
    const dueAt = getFieldError(error.details, 'dueAt');

    return {
      categoryId,
      priorityId,
      dueAt,
      global:
        categoryId || priorityId || dueAt
          ? undefined
          : error.message
    };
  }

  return {
    global: error instanceof Error ? error.message : 'Unable to triage request.'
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

  if (
    typeof details === 'object' &&
    details !== null &&
    'field' in details &&
    details.field === field
  ) {
    return `${field} is invalid.`;
  }

  return undefined;
}
