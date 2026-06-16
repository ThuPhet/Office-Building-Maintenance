import { FileInterceptor } from '@nestjs/platform-express';

import { getMaxFileSizeBytes } from './validate-uploaded-files';

export function UploadAvatarInterceptor() {
  return FileInterceptor('avatar', {
    limits: {
      fileSize: getMaxFileSizeBytes(),
      files: 1
    }
  });
}
