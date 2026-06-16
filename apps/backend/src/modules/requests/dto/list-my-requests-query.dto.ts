import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import {
  REQUEST_STATUS_CODES,
  type RequestStatusCode
} from '../../../common/constants/request-statuses.constant';

export class ListMyRequestsQueryDto {
  @IsOptional()
  @IsIn(REQUEST_STATUS_CODES)
  status?: RequestStatusCode;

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
  pageSize = 10;
}
