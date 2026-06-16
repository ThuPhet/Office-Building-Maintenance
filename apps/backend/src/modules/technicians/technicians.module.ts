import { Module } from '@nestjs/common';

import { PrismaModule } from '../../common/prisma/prisma.module';
import { SettingsModule } from '../settings/settings.module';
import {
  TechnicianSelfProfileController,
  TechniciansController
} from './technicians.controller';
import { TechnicianService } from './technicians.service';

@Module({
  imports: [PrismaModule, SettingsModule],
  controllers: [TechniciansController, TechnicianSelfProfileController],
  providers: [TechnicianService]
})
export class TechniciansModule {}
