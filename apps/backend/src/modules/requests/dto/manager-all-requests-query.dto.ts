import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from 'class-validator';

import {
  REQUEST_STATUS_CODES,
  type RequestStatusCode
} from '../../../common/constants/request-statuses.constant';

export type AssignmentScope = 'active' | 'any';
export type ManagerRequestSort = 'createdAt' | 'dueAt' | 'priority';

function toArray(value: unknown) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => String(item).split(','));
  }

  if (typeof value === 'string') {
    return value.split(',');
  }

  return value;
}

export class ManagerAllRequestsQueryDto {
  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsIn(REQUEST_STATUS_CODES, { each: true })
  status?: RequestStatusCode[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  priorityId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  locationId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  technicianId?: number;

  @IsOptional()
  @IsIn(['active', 'any'])
  assignmentScope: AssignmentScope = 'active';

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  overdue?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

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

  @IsOptional()
  @IsIn(['createdAt', 'dueAt', 'priority'])
  sort: ManagerRequestSort = 'createdAt';
}
