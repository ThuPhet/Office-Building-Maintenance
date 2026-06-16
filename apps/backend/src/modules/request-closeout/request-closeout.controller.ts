import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CloseRequestDto } from './dto/close-request.dto';
import { ReopenRequestDto } from './dto/reopen-request.dto';
import { RequestCloseoutService } from './request-closeout.service';

@Controller('manager')
@Roles('MANAGER')
export class RequestCloseoutController {
  constructor(private readonly closeoutService: RequestCloseoutService) {}

  @Post('requests/:id/close')
  @HttpCode(200)
  close(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CloseRequestDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.closeoutService.close(id, dto, user);
  }

  @Post('requests/:id/reopen')
  @HttpCode(200)
  reopen(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReopenRequestDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.closeoutService.reopen(id, dto, user);
  }
}
