import { FilesInterceptor } from '@nestjs/platform-express';

import {
  getMaxFileSizeBytes,
  getMaxFiles
} from './validate-uploaded-files';

export function UploadFilesInterceptor() {
  return FilesInterceptor('files', getMaxFiles(), {
    limits: {
      fileSize: getMaxFileSizeBytes(),
      files: getMaxFiles()
    }
  });
}
