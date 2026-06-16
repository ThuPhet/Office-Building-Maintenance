import { Body, Controller, HttpCode, Param, ParseIntPipe, Patch } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { RejectRequestDto } from './dto/reject-request.dto';
import { TriageRequestDto } from './dto/triage-request.dto';
import { TriageService } from './triage.service';

@Controller('manager')
@Roles('MANAGER')
export class TriageController {
  constructor(private readonly triageService: TriageService) {}

  @Patch('requests/:id/triage')
  @HttpCode(200)
  triage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TriageRequestDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.triageService.triage(id, dto, user);
  }

  @Patch('requests/:id/reject')
  @HttpCode(200)
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectRequestDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.triageService.reject(id, dto, user);
  }
}
