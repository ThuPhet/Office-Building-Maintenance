import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { RequestCloseoutController } from './request-closeout.controller';
import { RequestCloseoutService } from './request-closeout.service';

@Module({
  imports: [PrismaModule, NotificationsModule, RequestsModule],
  controllers: [RequestCloseoutController],
  providers: [RequestCloseoutService]
})
export class RequestCloseoutModule {}
