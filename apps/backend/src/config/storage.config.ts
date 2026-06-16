import { registerAs } from '@nestjs/config';

import {
  UPLOAD_ALLOWED_EXTENSIONS,
  UPLOAD_ALLOWED_MIME_TYPES,
  UPLOAD_MAX_FILE_MB,
  UPLOAD_MAX_FILES_PER_ACTION
} from '../common/constants/upload-policy.constant';

export const storageConfig = registerAs('storage', () => ({
  uploadDir: process.env.UPLOAD_DIR ?? './uploads',
  maxFileMb: Number(process.env.UPLOAD_MAX_FILE_MB ?? UPLOAD_MAX_FILE_MB),
  maxFilesPerAction: Number(
    process.env.UPLOAD_MAX_FILES_PER_ACTION ?? UPLOAD_MAX_FILES_PER_ACTION
  ),
  allowedExtensions: UPLOAD_ALLOWED_EXTENSIONS,
  allowedMimeTypes: UPLOAD_ALLOWED_MIME_TYPES
}));
