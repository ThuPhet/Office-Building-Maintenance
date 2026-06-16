import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength
} from 'class-validator';

import {
  PUBLIC_REGISTRATION_ROLE_CODES,
  type PublicRegistrationRoleCode
} from '../../../common/constants/registration.constants';

export class RegisterRequestDto {
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  fullName!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9._-]{3,64}$/)
  username!: string;

  @IsEmail()
  @MaxLength(150)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;

  @IsIn(PUBLIC_REGISTRATION_ROLE_CODES)
  requestedRole!: PublicRegistrationRoleCode;
}
