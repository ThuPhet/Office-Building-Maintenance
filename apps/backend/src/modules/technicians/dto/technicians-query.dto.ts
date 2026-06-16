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

export type TechnicianWorkloadBand = 'idle' | 'balanced' | 'busy' | 'overloaded';
export type TechnicianSort = 'fullName' | 'activeAssignmentCount' | 'lastAssignedAt';

export class TechniciansQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  status?: string;

  @IsOptional()
  @IsIn(['idle', 'balanced', 'busy', 'overloaded'])
  workload?: TechnicianWorkloadBand;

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
  @IsIn(['fullName', 'activeAssignmentCount', 'lastAssignedAt'])
  sort: TechnicianSort = 'fullName';
}
