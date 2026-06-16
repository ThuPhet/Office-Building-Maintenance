import type { LoginRequest } from '@/features/auth/types/auth.types';

export interface LoginValidationErrors {
  identifier?: string;
  password?: string;
}

export function validateLoginRequest(
  values: LoginRequest
): LoginValidationErrors {
  const errors: LoginValidationErrors = {};

  if (values.identifier.trim().length < 3) {
    errors.identifier = 'Enter at least 3 characters.';
  }

  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

export function hasLoginValidationErrors(errors: LoginValidationErrors) {
  return Boolean(errors.identifier || errors.password);
}
