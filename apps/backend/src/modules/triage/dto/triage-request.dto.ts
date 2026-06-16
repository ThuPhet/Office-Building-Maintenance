import { IsISO8601, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class TriageRequestDto {
  @IsInt()
  @Min(1)
  categoryId!: number;

  @IsInt()
  @Min(1)
  priorityId!: number;

  @IsISO8601({ strict: true })
  dueAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
