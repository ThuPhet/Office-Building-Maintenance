import { Controller, Get, Query } from '@nestjs/common';

import { Roles } from '../../common/decorators/roles.decorator';
import { ReportsQueryDto } from './dto/reports-query.dto';
import { ReportsService } from './reports.service';

@Controller('manager/reports')
@Roles('MANAGER')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  reports(@Query() query: ReportsQueryDto) {
    return this.reportsService.getReports(query);
  }
}
