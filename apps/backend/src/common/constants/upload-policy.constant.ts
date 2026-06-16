export const UPLOAD_ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const UPLOAD_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const UPLOAD_MAX_FILES_PER_ACTION = 3;
export const UPLOAD_MAX_FILE_MB = 5;

export type UploadAllowedExtension =
  (typeof UPLOAD_ALLOWED_EXTENSIONS)[number];
export type UploadAllowedMimeType =
  (typeof UPLOAD_ALLOWED_MIME_TYPES)[number];
