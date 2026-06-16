import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from 'class-validator';

import {
  REGISTRATION_REQUEST_STATUS,
  type RegistrationRequestStatus
} from '../../../common/constants/registration.constants';

const REGISTRATION_STATUSES = Object.values(REGISTRATION_REQUEST_STATUS);

export class ListRegistrationRequestsQueryDto {
  @IsOptional()
  @IsIn(REGISTRATION_STATUSES)
  status?: RegistrationRequestStatus;

  @IsOptional()
  @IsString()
  @MaxLength(150)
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
}
