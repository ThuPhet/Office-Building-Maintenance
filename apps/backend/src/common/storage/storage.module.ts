import { Module } from '@nestjs/common';

import { LocalFsStorageAdapter } from './local-fs-storage.adapter';
import { STORAGE_ADAPTER } from './storage.constants';

@Module({
  providers: [
    LocalFsStorageAdapter,
    {
      provide: STORAGE_ADAPTER,
      useExisting: LocalFsStorageAdapter
    }
  ],
  exports: [STORAGE_ADAPTER, LocalFsStorageAdapter]
})
export class StorageModule {}
