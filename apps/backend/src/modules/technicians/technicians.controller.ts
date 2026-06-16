import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { TechnicianService } from './technicians.service';
import { TechniciansQueryDto } from './dto/technicians-query.dto';

@Controller('manager/technicians')
@Roles('MANAGER')
export class TechniciansController {
  constructor(private readonly techniciansService: TechnicianService) {}

  @Get()
  list(@Query() query: TechniciansQueryDto) {
    return this.techniciansService.list(query);
  }

  @Get(':id')
  profile(@Param('id', ParseIntPipe) id: number) {
    return this.techniciansService.profile(id);
  }
}

@Controller('technician/profile')
@Roles('TECHNICIAN')
export class TechnicianSelfProfileController {
  constructor(private readonly techniciansService: TechnicianService) {}

  @Get()
  profile(@CurrentUser() user: AuthenticatedUser) {
    return this.techniciansService.profileForCurrentUser(user);
  }
}
