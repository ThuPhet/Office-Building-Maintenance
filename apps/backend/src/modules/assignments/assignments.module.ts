import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import {
  AssignmentsController,
  EligibleTechniciansController
} from './assignments.controller';
import { AssignmentsService } from './assignments.service';

@Module({
  imports: [PrismaModule, NotificationsModule, RequestsModule],
  controllers: [AssignmentsController, EligibleTechniciansController],
  providers: [AssignmentsService]
})
export class AssignmentsModule {}
