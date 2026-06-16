import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_QUEUE_STATUS_CODES
} from '../../../common/constants/request-statuses.constant';

export type ManagerQueueStatus = (typeof MANAGER_QUEUE_STATUS_CODES)[number];

export class ManagerQueueQueryDto {
  @IsOptional()
  @IsIn(MANAGER_QUEUE_STATUS_CODES)
  status?: ManagerQueueStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  priorityId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}
