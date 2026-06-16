import { formatDateTime } from './date';

export { formatDateTime };

export function formatTicketNo(value: string) {
  return value.startsWith('REQ-') ? value : `REQ-${value}`;
}

export function formatFileSize(bytes: string | number | undefined) {
  if (bytes === undefined) {
    return 'Unknown size';
  }

  const size = Number(bytes);

  if (!Number.isFinite(size)) {
    return 'Unknown size';
  }

  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
