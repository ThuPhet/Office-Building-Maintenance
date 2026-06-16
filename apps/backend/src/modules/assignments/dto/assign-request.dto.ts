import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class AssignRequestDto {
  @IsInt()
  @Min(1)
  technicianId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  assignmentNote?: string;
}
