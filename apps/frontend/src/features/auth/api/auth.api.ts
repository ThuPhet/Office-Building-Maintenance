import { apiClient } from '@/shared/lib/api-client';

import type {
  CurrentUser,
  ChangePasswordInput,
  ChangePasswordResponse,
  LoginRequest,
  LoginResponse,
  RefreshResponse,
  UpdateProfileInput
} from '../types/auth.types';

export function login(body: LoginRequest): Promise<LoginResponse> {
  return apiClient<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

export function refresh(): Promise<RefreshResponse> {
  return apiClient<RefreshResponse>('/auth/refresh', {
    method: 'POST'
  });
}

export async function logout(): Promise<void> {
  await apiClient<{ loggedOut: boolean }>('/auth/logout', {
    method: 'POST'
  });
}

export function getCurrentUser(): Promise<CurrentUser> {
  return apiClient<CurrentUser>('/auth/me');
}

export function updateProfile(body: UpdateProfileInput): Promise<CurrentUser> {
  return apiClient<CurrentUser>('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

export function updateAvatar(file: File): Promise<CurrentUser> {
  const formData = new FormData();
  formData.append('avatar', file);

  return apiClient<CurrentUser>('/auth/avatar', {
    method: 'POST',
    body: formData
  });
}

export function changePassword(
  body: ChangePasswordInput
): Promise<ChangePasswordResponse> {
  return apiClient<ChangePasswordResponse>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}
