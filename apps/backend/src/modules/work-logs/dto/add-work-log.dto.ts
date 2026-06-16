import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength
} from 'class-validator';

export const WORK_STATUS_TRANSITIONS = [
  'START_WORK',
  'PUT_ON_HOLD',
  'RESUME_WORK'
] as const;

export type WorkStatusTransition = (typeof WORK_STATUS_TRANSITIONS)[number];

export class AddWorkLogDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  logNote!: string;

  @IsOptional()
  @IsIn(WORK_STATUS_TRANSITIONS)
  statusTransition?: WorkStatusTransition;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(24 * 60)
  timeSpentMinutes?: number;
}
