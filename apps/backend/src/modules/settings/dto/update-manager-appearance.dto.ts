import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateManagerAppearanceDto {
  @IsOptional()
  @IsIn(['SYSTEM_LIGHT'])
  themeMode?: 'SYSTEM_LIGHT';

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(16)
  language?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  timeZone?: string;
}
