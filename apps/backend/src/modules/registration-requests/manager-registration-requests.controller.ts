import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query
} from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { ListRegistrationRequestsQueryDto } from './dto/list-registration-requests-query.dto';
import { RejectRegistrationRequestDto } from './dto/reject-registration-request.dto';
import { RegistrationRequestsService } from './registration-requests.service';

@Controller('manager/registration-requests')
@Roles('MANAGER')
export class ManagerRegistrationRequestsController {
  constructor(
    private readonly registrationRequestsService: RegistrationRequestsService
  ) {}

  @Get()
  list(@Query() query: ListRegistrationRequestsQueryDto) {
    return this.registrationRequestsService.listForManager(query);
  }

  @Get(':id')
  detail(@Param('id', ParseIntPipe) id: number) {
    return this.registrationRequestsService.getByIdForManager(id);
  }

  @Post(':id/approve')
  @HttpCode(200)
  approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.registrationRequestsService.approve(id, user);
  }

  @Post(':id/reject')
  @HttpCode(200)
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectRegistrationRequestDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.registrationRequestsService.reject(id, dto, user);
  }
}
