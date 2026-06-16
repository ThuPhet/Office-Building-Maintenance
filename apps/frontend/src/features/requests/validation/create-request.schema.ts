import { validateFiles } from '@/shared/lib/upload-validation';

import type { CreateRequestPayload } from '../types/request.types';

export interface CreateRequestFormValues {
  title: string;
  description: string;
  locationId: string;
  reportedCategoryId: string;
  reportedPriorityId: string;
}

export interface CreateRequestValidationErrors {
  title?: string;
  description?: string;
  locationId?: string;
  reportedCategoryId?: string;
  reportedPriorityId?: string;
  files?: string;
}

export function validateCreateRequest(
  values: CreateRequestFormValues,
  files: File[]
): CreateRequestValidationErrors {
  const errors: CreateRequestValidationErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();

  if (title.length < 5) {
    errors.title = 'Title must be at least 5 characters.';
  } else if (title.length > 200) {
    errors.title = 'Title must be 200 characters or fewer.';
  }

  if (description.length > 2000) {
    errors.description = 'Description must be 2000 characters or fewer.';
  }

  if (!values.locationId) {
    errors.locationId = 'Choose the affected location.';
  }

  const fileError = validateFiles(files);

  if (fileError) {
    errors.files = fileError;
  }

  return errors;
}

export function hasCreateRequestValidationErrors(
  errors: CreateRequestValidationErrors
) {
  return Boolean(
    errors.title ||
      errors.description ||
      errors.locationId ||
      errors.reportedCategoryId ||
      errors.reportedPriorityId ||
      errors.files
  );
}

export function toCreateRequestPayload(
  values: CreateRequestFormValues
): CreateRequestPayload {
  return {
    title: values.title.trim(),
    description: values.description.trim() || undefined,
    locationId: Number(values.locationId),
    reportedCategoryId: values.reportedCategoryId
      ? Number(values.reportedCategoryId)
      : undefined,
    reportedPriorityId: values.reportedPriorityId
      ? Number(values.reportedPriorityId)
      : undefined
  };
}
