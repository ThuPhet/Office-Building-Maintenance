import type { RoleCode } from '@/shared/constants/roles';

export interface CurrentUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  accountStatus?: string;
  createdAt?: string;
  role: RoleCode;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: CurrentUser;
}

export interface RefreshResponse {
  accessToken: string;
  user: CurrentUser;
}

export interface UpdateProfileInput {
  fullName?: string;
  phone?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  updated: boolean;
}
