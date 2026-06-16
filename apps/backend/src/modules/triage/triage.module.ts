import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { TriageController } from './triage.controller';
import { TriageService } from './triage.service';

@Module({
  imports: [PrismaModule, NotificationsModule, RequestsModule],
  controllers: [TriageController],
  providers: [TriageService]
})
export class TriageModule {}
