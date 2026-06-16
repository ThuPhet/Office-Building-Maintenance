import {
  UPLOAD_ALLOWED_EXTENSIONS,
  UPLOAD_ALLOWED_MIME_TYPES,
  UPLOAD_MAX_FILE_MB,
  UPLOAD_MAX_FILES_PER_ACTION
} from '@/shared/constants/upload-policy';

const allowedExtensions = new Set<string>(UPLOAD_ALLOWED_EXTENSIONS);
const allowedMimeTypes = new Set<string>(UPLOAD_ALLOWED_MIME_TYPES);
const maxFileSizeBytes = UPLOAD_MAX_FILE_MB * 1024 * 1024;

export function validateFiles(files: File[]) {
  if (files.length > UPLOAD_MAX_FILES_PER_ACTION) {
    return `Upload up to ${UPLOAD_MAX_FILES_PER_ACTION} images.`;
  }

  for (const file of files) {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

    if (!allowedExtensions.has(extension)) {
      return 'Only JPG, JPEG, or PNG images are allowed.';
    }

    if (!allowedMimeTypes.has(file.type)) {
      return 'Only image/jpeg and image/png files are allowed.';
    }

    if (file.size > maxFileSizeBytes) {
      return `Each image must be ${UPLOAD_MAX_FILE_MB}MB or smaller.`;
    }
  }

  return undefined;
}
