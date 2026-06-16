import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { StorageModule } from '../../common/storage/storage.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SettingsModule } from '../settings/settings.module';
import { ManagerRequestsController } from './manager-requests.controller';
import {
  EmployeeRequestsController,
  RequestsController,
  TechnicianRequestsController
} from './requests.controller';
import { RequestsService } from './requests.service';
import { TicketSequenceService } from './ticket-sequence.service';

@Module({
  imports: [PrismaModule, StorageModule, NotificationsModule, SettingsModule],
  controllers: [
    RequestsController,
    EmployeeRequestsController,
    ManagerRequestsController,
    TechnicianRequestsController
  ],
  providers: [RequestsService, TicketSequenceService],
  exports: [RequestsService]
})
export class RequestsModule {}
