import { apiClient, apiClientBlob } from '@/shared/lib/api-client';

import type {
  UploadEvidenceInput,
  UploadEvidenceResult
} from '../types/attachment.types';

export function uploadEvidence(input: UploadEvidenceInput) {
  const formData = new FormData();

  formData.append('label', input.label);
  input.files.forEach((file) => formData.append('files', file));

  return apiClient<UploadEvidenceResult>(
    `/technician/assignments/${input.requestId}/evidence`,
    {
      method: 'POST',
      body: formData
    }
  );
}

export function getEvidenceAttachmentBlob(url: string) {
  return apiClientBlob(url);
}
