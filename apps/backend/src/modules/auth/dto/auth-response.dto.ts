import type { RoleCode } from '../../../common/constants/roles.constant';

export interface CurrentUserDto {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  accountStatus: string;
  createdAt: string;
  role: RoleCode;
}

export interface LoginResponseDto {
  accessToken: string;
  user: CurrentUserDto;
}

export interface RefreshResponseDto {
  accessToken: string;
  user: CurrentUserDto;
}
