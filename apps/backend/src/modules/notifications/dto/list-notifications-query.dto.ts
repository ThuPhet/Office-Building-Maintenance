import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export type NotificationReadStatus = 'all' | 'read' | 'unread';

export class ListNotificationsQueryDto {
  @IsOptional()
  @IsIn(['all', 'read', 'unread'])
  status: NotificationReadStatus = 'all';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}
