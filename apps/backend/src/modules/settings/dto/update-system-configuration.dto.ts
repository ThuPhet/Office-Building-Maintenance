import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength
} from 'class-validator';

export class UpdateSystemConfigurationDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  defaultPriorityCode?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  technicianWorkloadLimit?: number;
}
