import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { appConfig } from './config/app.config';
import { authConfig } from './config/auth.config';
import { databaseConfig } from './config/database.config';
import { storageConfig } from './config/storage.config';
import { AssignmentsModule } from './modules/assignments/assignments.module';
import { AttachmentsModule } from './modules/attachments/attachments.module';
import { AuthModule } from './modules/auth/auth.module';
import { CommentsModule } from './modules/comments/comments.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { HealthModule } from './modules/health/health.module';
import { MasterDataModule } from './modules/master-data/master-data.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RegistrationRequestsModule } from './modules/registration-requests/registration-requests.module';
import { RequestCloseoutModule } from './modules/request-closeout/request-closeout.module';
import { RequestsModule } from './modules/requests/requests.module';
import { ReportsModule } from './modules/reports/reports.module';
import { SettingsModule } from './modules/settings/settings.module';
import { TechniciansModule } from './modules/technicians/technicians.module';
import { TriageModule } from './modules/triage/triage.module';
import { WorkLogsModule } from './modules/work-logs/work-logs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
      load: [appConfig, authConfig, databaseConfig, storageConfig]
    }),
    AssignmentsModule,
    AttachmentsModule,
    AuthModule,
    CommentsModule,
    DashboardModule,
    HealthModule,
    MasterDataModule,
    NotificationsModule,
    RegistrationRequestsModule,
    RequestCloseoutModule,
    RequestsModule,
    ReportsModule,
    SettingsModule,
    TechniciansModule,
    TriageModule,
    WorkLogsModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    }
  ]
})
export class AppModule {}
