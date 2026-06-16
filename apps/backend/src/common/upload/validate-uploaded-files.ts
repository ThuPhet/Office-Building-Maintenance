import { BadRequestException } from '@nestjs/common';
import path from 'node:path';

import {
  UPLOAD_ALLOWED_EXTENSIONS,
  UPLOAD_ALLOWED_MIME_TYPES,
  UPLOAD_MAX_FILE_MB,
  UPLOAD_MAX_FILES_PER_ACTION
} from '../constants/upload-policy.constant';
import type { UploadedFile } from './uploaded-file';

const allowedExtensions = new Set<string>(UPLOAD_ALLOWED_EXTENSIONS);
const allowedMimeTypes = new Set<string>(UPLOAD_ALLOWED_MIME_TYPES);

export function validateUploadedFiles(
  files: UploadedFile[] = [],
  field = 'files'
) {
  if (files.length > getMaxFiles()) {
    throwFilesError(`Upload up to ${getMaxFiles()} files per request.`, field);
  }

  const maxBytes = getMaxFileSizeBytes();

  for (const file of files) {
    const extension = path
      .extname(file.originalname)
      .replace('.', '')
      .toLowerCase();

    if (!allowedExtensions.has(extension)) {
      throwFilesError('Only JPG, JPEG, or PNG files are allowed.', field);
    }

    if (!allowedMimeTypes.has(file.mimetype)) {
      throwFilesError('Only image/jpeg and image/png files are allowed.', field);
    }

    if (file.size > maxBytes) {
      throwFilesError(`Each file must be ${getMaxFileMb()}MB or smaller.`, field);
    }
  }
}

export function getMaxFiles() {
  return Number(
    process.env.UPLOAD_MAX_FILES_PER_ACTION ?? UPLOAD_MAX_FILES_PER_ACTION
  );
}

export function getMaxFileMb() {
  return Number(process.env.UPLOAD_MAX_FILE_MB ?? UPLOAD_MAX_FILE_MB);
}

export function getMaxFileSizeBytes() {
  return getMaxFileMb() * 1024 * 1024;
}

function throwFilesError(message: string, field: string): never {
  throw new BadRequestException({
    message,
    details: { field }
  });
}
