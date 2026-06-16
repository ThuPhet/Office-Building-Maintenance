import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UploadFilesInterceptor } from '../../common/upload/upload-files.interceptor';
import type { UploadedFile } from '../../common/upload/uploaded-file';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AttachmentsService } from './attachments.service';
import { UploadEvidenceDto } from './dto/upload-evidence.dto';

@Controller('technician/assignments')
@Roles('TECHNICIAN')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post(':requestId/evidence')
  @HttpCode(200)
  @UseInterceptors(UploadFilesInterceptor())
  uploadEvidence(
    @Param('requestId', ParseIntPipe) requestId: number,
    @UploadedFiles() files: UploadedFile[] = [],
    @Body() dto: UploadEvidenceDto,
    @CurrentUser() technician: AuthenticatedUser
  ) {
    return this.attachmentsService.uploadEvidence(requestId, files, dto, technician);
  }
}
