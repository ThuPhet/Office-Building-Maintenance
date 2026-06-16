import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

import type { UploadedFile } from '../upload/uploaded-file';
import type { StorageAdapter, StoredFile } from './storage.adapter';

@Injectable()
export class LocalFsStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;

  constructor(configService: ConfigService) {
    this.rootDir = path.resolve(
      configService.get<string>('storage.uploadDir') ?? './uploads'
    );
  }

  async save(scope: string, file: UploadedFile): Promise<StoredFile> {
    const extension = path.extname(file.originalname).toLowerCase() || '.bin';
    const normalizedScope = this.normalizeScope(scope);
    const fileName = `${randomUUID()}${extension}`;
    const relativePath = path.posix.join(normalizedScope, fileName);
    const absolutePath = this.resolveStoredPath(relativePath);

    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    return {
      storedPath: relativePath,
      size: file.size,
      mimeType: file.mimetype,
      originalName: file.originalname
    };
  }

  async remove(storedPath: string): Promise<void> {
    try {
      await fs.unlink(this.resolveStoredPath(storedPath));
    } catch {
      // Best-effort cleanup. Missing files should not mask the business error.
    }
  }

  resolveStoredPath(storedPath: string) {
    const resolved = path.resolve(this.rootDir, ...storedPath.split('/'));

    if (!resolved.startsWith(this.rootDir)) {
      throw new Error('Stored path escapes upload directory');
    }

    return resolved;
  }

  private normalizeScope(scope: string) {
    return scope
      .split(/[\\/]+/)
      .filter(Boolean)
      .join('/');
  }
}
