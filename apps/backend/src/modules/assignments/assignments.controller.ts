import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post
} from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { AssignmentsService } from './assignments.service';
import { AssignRequestDto } from './dto/assign-request.dto';
import { ReassignRequestDto } from './dto/reassign-request.dto';

@Controller('manager')
@Roles('MANAGER')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post('requests/:id/assignments')
  @HttpCode(200)
  assign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignRequestDto,
    @CurrentUser() manager: AuthenticatedUser
  ) {
    return this.assignmentsService.assign(id, dto, manager);
  }

  @Post('requests/:id/reassign')
  @HttpCode(200)
  reassign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReassignRequestDto,
    @CurrentUser() manager: AuthenticatedUser
  ) {
    return this.assignmentsService.reassign(id, dto, manager);
  }
}

@Controller('manager/technicians')
@Roles('MANAGER')
export class EligibleTechniciansController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Get('eligible')
  eligible() {
    return this.assignmentsService.listEligibleTechnicians();
  }
}
