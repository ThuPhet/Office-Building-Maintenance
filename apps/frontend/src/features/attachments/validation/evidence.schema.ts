import { z } from 'zod';

import { validateFiles } from '@/shared/lib/upload-validation';

export const evidenceLabelSchema = z.enum(['BEFORE', 'AFTER', 'OTHER']);

export function validateEvidenceFiles(files: File[]) {
  if (files.length === 0) {
    return 'Choose at least one evidence image.';
  }

  return validateFiles(files);
}
