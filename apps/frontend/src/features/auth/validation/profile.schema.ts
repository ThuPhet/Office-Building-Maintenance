import type {
  ChangePasswordInput,
  UpdateProfileInput
} from '@/features/auth/types/auth.types';

export interface ProfileValidationErrors {
  fullName?: string;
  phone?: string;
}

export interface ChangePasswordValidationErrors {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export function validateProfileUpdate(
  values: UpdateProfileInput
): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};
  const fullName = values.fullName?.trim() ?? '';
  const phone = values.phone?.trim() ?? '';

  if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Full name must be 150 characters or fewer.';
  }

  if (phone.length > 32) {
    errors.phone = 'Phone must be 32 characters or fewer.';
  }

  return errors;
}

export function validatePasswordChange(
  values: ChangePasswordInput & { confirmPassword: string }
): ChangePasswordValidationErrors {
  const errors: ChangePasswordValidationErrors = {};

  if (values.currentPassword.length < 8) {
    errors.currentPassword = 'Current password must be at least 8 characters.';
  }

  if (values.newPassword.length < 8) {
    errors.newPassword = 'New password must be at least 8 characters.';
  } else if (values.newPassword.length > 72) {
    errors.newPassword = 'New password must be 72 characters or fewer.';
  }

  if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function hasProfileValidationErrors(errors: ProfileValidationErrors) {
  return Boolean(errors.fullName || errors.phone);
}

export function hasPasswordValidationErrors(
  errors: ChangePasswordValidationErrors
) {
  return Boolean(
    errors.currentPassword || errors.newPassword || errors.confirmPassword
  );
}
