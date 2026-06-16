import { Controller, Get, Param, ParseIntPipe, Query, Res } from '@nestjs/common';
import type { Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ManagerAllRequestsQueryDto } from './dto/manager-all-requests-query.dto';
import { ManagerQueueQueryDto } from './dto/manager-queue-query.dto';
import { RequestsService } from './requests.service';

@Controller('manager')
@Roles('MANAGER')
export class ManagerRequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get('queue')
  queue(@Query() query: ManagerQueueQueryDto) {
    return this.requestsService.listForManagerQueue(query);
  }

  @Get('requests')
  requests(@Query() query: ManagerAllRequestsQueryDto) {
    return this.requestsService.listForManagerAll(query);
  }

  @Get('requests/:id')
  detail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.requestsService.getDetailForManager(id, user);
  }

  @Get('requests/:requestId/attachments/:attachmentId')
  async attachment(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @Res() response: Response
  ) {
    const attachment =
      await this.requestsService.getManagerRequestAttachmentFile(
        requestId,
        attachmentId
      );

    response.type(attachment.mimeType ?? 'application/octet-stream');
    response.sendFile(attachment.absolutePath);
  }
}
