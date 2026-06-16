import { FormEvent, useState } from 'react';

import { ApiClientError } from '@/shared/lib/api-client';
import { Button, FilePicker, Select } from '@/shared/ui';
import { useUploadEvidence } from '../hooks/use-upload-evidence';
import type { EvidenceLabel } from '../types/attachment.types';
import {
  evidenceLabelSchema,
  validateEvidenceFiles
} from '../validation/evidence.schema';

interface EvidenceUploadFormProps {
  disabled?: boolean;
  requestId: string;
  onUploaded?: () => void;
}

interface EvidenceErrors {
  files?: string;
  label?: string;
  global?: string;
}

const evidenceLabelOptions = [
  { label: 'Before', value: 'BEFORE' },
  { label: 'After', value: 'AFTER' },
  { label: 'Other', value: 'OTHER' }
];

export function EvidenceUploadForm({
  disabled = false,
  onUploaded,
  requestId
}: EvidenceUploadFormProps) {
  const uploadMutation = useUploadEvidence();
  const [label, setLabel] = useState<EvidenceLabel>('OTHER');
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<EvidenceErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | undefined>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage(undefined);

    const fileError = validateEvidenceFiles(files);
    const parsedLabel = evidenceLabelSchema.safeParse(label);

    if (fileError || !parsedLabel.success) {
      setErrors({
        files: fileError,
        label: parsedLabel.success ? undefined : 'Choose an evidence label.'
      });
      return;
    }

    try {
      await uploadMutation.mutateAsync({
        requestId,
        label: parsedLabel.data,
        files
      });
      setFiles([]);
      setLabel('OTHER');
      setErrors({});
      setSuccessMessage('Evidence uploaded.');
      onUploaded?.();
    } catch (nextError) {
      setErrors(resolveEvidenceErrors(nextError));
    }
  }

  if (disabled) {
    return (
      <div className="disabled-panel">
        Evidence upload is available only while the task is Assigned, In Progress, or On Hold.
      </div>
    );
  }

  return (
    <form className="evidence-upload-form" onSubmit={handleSubmit}>
      {successMessage ? <div className="success-panel">{successMessage}</div> : null}
      {errors.global ? <div className="auth-form__error">{errors.global}</div> : null}
      <div className="form-grid form-grid--two">
        <Select
          errorText={errors.label}
          id="evidence-label"
          label="Evidence label"
          onChange={(event) => {
            setLabel(event.target.value as EvidenceLabel);
            setErrors((current) => ({ ...current, label: undefined }));
          }}
          options={evidenceLabelOptions}
          value={label}
        />
      </div>
      <FilePicker
        errorText={errors.files}
        files={files}
        onChange={(nextFiles) => {
          setFiles(nextFiles);
          setErrors((current) => ({ ...current, files: undefined }));
          setSuccessMessage(undefined);
        }}
        title="Upload technician evidence"
      />
      <div className="evidence-upload-form__actions">
        <Button
          disabled={files.length === 0}
          isLoading={uploadMutation.isPending}
          type="submit"
        >
          Upload Evidence
        </Button>
      </div>
    </form>
  );
}

function resolveEvidenceErrors(error: unknown): EvidenceErrors {
  if (error instanceof ApiClientError) {
    const files = getFieldError(error.details, 'files');
    const label = getFieldError(error.details, 'label');

    return {
      files,
      label,
      global: files || label ? undefined : error.message
    };
  }

  return {
    global: error instanceof Error ? error.message : 'Unable to upload evidence.'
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
    return field === 'files' ? 'Check file count, type, and size.' : undefined;
  }

  return undefined;
}
