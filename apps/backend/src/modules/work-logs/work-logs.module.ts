import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { WorkLogsController } from './work-logs.controller';
import { WorkLogsService } from './work-logs.service';

@Module({
  imports: [PrismaModule, NotificationsModule, RequestsModule],
  controllers: [WorkLogsController],
  providers: [WorkLogsService]
})
export class WorkLogsModule {}
