import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors
} from '@nestjs/common';
import type { Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UploadFilesInterceptor } from '../../common/upload/upload-files.interceptor';
import type { UploadedFile } from '../../common/upload/uploaded-file';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CreateRequestPayloadDto } from './dto/create-request.dto';
import { ListMyRequestsQueryDto } from './dto/list-my-requests-query.dto';
import { TechnicianTasksQueryDto } from './dto/technician-tasks-query.dto';
import { ParsePayloadPipe } from './parse-payload.pipe';
import { RequestsService } from './requests.service';

@Controller('requests')
@Roles('EMPLOYEE')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(UploadFilesInterceptor())
  create(
    @Body('payload', ParsePayloadPipe) payload: unknown,
    @UploadedFiles() files: UploadedFile[] = [],
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.create(
      payload as CreateRequestPayloadDto,
      files,
      user
    );
  }
}

@Controller('employee/requests')
@Roles('EMPLOYEE')
export class EmployeeRequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get()
  list(
    @Query() query: ListMyRequestsQueryDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.listMyRequests(query, user);
  }

  @Get(':id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.getMyRequestDetail(id, user);
  }

  @Get(':requestId/attachments/:attachmentId')
  async attachment(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Res() response: Response
  ) {
    const attachment = await this.requestsService.getMyRequestAttachmentFile(
      requestId,
      attachmentId,
      user
    );

    response.type(attachment.mimeType ?? 'application/octet-stream');
    response.sendFile(attachment.absolutePath);
  }
}

@Controller('technician/assignments')
@Roles('TECHNICIAN')
export class TechnicianRequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get()
  list(
    @Query() query: TechnicianTasksQueryDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.listForTechnician(query, user);
  }

  @Get(':id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.getDetailForTechnician(id, user);
  }

  @Get(':requestId/attachments/:attachmentId')
  async attachment(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Res() response: Response
  ) {
    const attachment =
      await this.requestsService.getTechnicianRequestAttachmentFile(
        requestId,
        attachmentId,
        user
      );

    response.type(attachment.mimeType ?? 'application/octet-stream');
    response.sendFile(attachment.absolutePath);
  }
}
