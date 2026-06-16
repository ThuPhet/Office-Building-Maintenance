import type { UploadedFile } from '../upload/uploaded-file';

export interface StoredFile {
  storedPath: string;
  size: number;
  mimeType: string;
  originalName: string;
}

export interface StorageAdapter {
  save(scope: string, file: UploadedFile): Promise<StoredFile>;
  remove(storedPath: string): Promise<void>;
}
