import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ManagerRegistrationRequestsController } from './manager-registration-requests.controller';
import { PublicRegistrationRequestsController } from './registration-requests.controller';
import { RegistrationRequestsService } from './registration-requests.service';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [
    PublicRegistrationRequestsController,
    ManagerRegistrationRequestsController
  ],
  providers: [RegistrationRequestsService]
})
export class RegistrationRequestsModule {}
