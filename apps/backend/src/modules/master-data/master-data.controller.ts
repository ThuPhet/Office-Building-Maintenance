import { Controller, Get } from '@nestjs/common';

import { Roles } from '../../common/decorators/roles.decorator';
import { MasterDataService } from './master-data.service';

@Controller('master-data')
@Roles('EMPLOYEE', 'MANAGER', 'TECHNICIAN')
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get('locations')
  locations() {
    return this.masterDataService.listLocations();
  }

  @Get('categories')
  categories() {
    return this.masterDataService.listCategories();
  }

  @Get('priorities')
  priorities() {
    return this.masterDataService.listPriorities();
  }
}
