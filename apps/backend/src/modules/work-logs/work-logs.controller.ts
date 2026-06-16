import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AddWorkLogDto } from './dto/add-work-log.dto';
import { ResolveTaskDto } from './dto/resolve-task.dto';
import { WorkLogsService } from './work-logs.service';

@Controller('technician/assignments')
@Roles('TECHNICIAN')
export class WorkLogsController {
  constructor(private readonly workLogsService: WorkLogsService) {}

  @Post(':requestId/work-logs')
  @HttpCode(200)
  addLog(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body() dto: AddWorkLogDto,
    @CurrentUser() technician: AuthenticatedUser
  ) {
    return this.workLogsService.addLog(requestId, dto, technician);
  }

  @Post(':requestId/resolve')
  @HttpCode(200)
  resolve(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body() dto: ResolveTaskDto,
    @CurrentUser() technician: AuthenticatedUser
  ) {
    return this.workLogsService.resolve(requestId, dto, technician);
  }
}
