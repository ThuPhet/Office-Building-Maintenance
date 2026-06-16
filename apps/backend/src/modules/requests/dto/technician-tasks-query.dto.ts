import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

import { REQUEST_STATUS_CODES } from '../../../common/constants/request-statuses.constant';

export class TechnicianTasksQueryDto {
  @IsOptional()
  @IsIn(REQUEST_STATUS_CODES)
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  priorityId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  pageSize?: number;
}
