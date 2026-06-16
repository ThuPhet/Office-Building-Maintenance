import { Controller, Get, Query } from '@nestjs/common';

import { Roles } from '../../common/decorators/roles.decorator';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardService } from './dashboard.service';

@Controller('manager/dashboard')
@Roles('MANAGER')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  dashboard(@Query() query: DashboardQueryDto) {
    return this.dashboardService.getManagerDashboard(query);
  }
}
