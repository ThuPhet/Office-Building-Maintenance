import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength
} from 'class-validator';

export class CreateRequestPayloadDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  locationId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  reportedCategoryId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  reportedPriorityId?: number;

  @IsString()
  @MinLength(5)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}
