import { Type } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { ValidateNested } from 'class-validator';

export class UpdateNotificationEventGroupsDto {
  @IsOptional()
  @IsBoolean()
  newMaintenanceRequests?: boolean;

  @IsOptional()
  @IsBoolean()
  taskAssigned?: boolean;

  @IsOptional()
  @IsBoolean()
  taskCompletion?: boolean;

  @IsOptional()
  @IsBoolean()
  systemAnnouncements?: boolean;
}

export class UpdateNotificationPreferencesDto {
  @IsOptional()
  @IsBoolean()
  newTaskAssigned?: boolean;

  @IsOptional()
  @IsBoolean()
  taskUpdates?: boolean;

  @IsOptional()
  @IsBoolean()
  overdueAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  weeklySummaryEmails?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateNotificationEventGroupsDto)
  eventGroups?: UpdateNotificationEventGroupsDto;
}

export interface NotificationEventGroupPreferencesDto {
  newMaintenanceRequests: boolean;
  taskAssigned: boolean;
  taskCompletion: boolean;
  systemAnnouncements: boolean;
}

export interface NotificationPreferencesDto {
  newTaskAssigned: boolean;
  taskUpdates: boolean;
  overdueAlerts: boolean;
  weeklySummaryEmails: boolean;
  eventGroups: NotificationEventGroupPreferencesDto;
}
