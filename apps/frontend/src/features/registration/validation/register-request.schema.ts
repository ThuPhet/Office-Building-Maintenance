import type {
  RegisterRequestPayload,
  RequestedRole
} from '@/features/registration/types/registration.types';

export interface RegisterRequestValidationErrors {
  fullName?: string;
  username?: string;
  email?: string;
  password?: string;
  phone?: string;
  department?: string;
  requestedRole?: string;
}

const usernamePattern = /^[a-zA-Z0-9._-]{3,64}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedRoles: RequestedRole[] = ['EMPLOYEE', 'TECHNICIAN'];

export function validateRegisterRequest(
  values: RegisterRequestPayload
): RegisterRequestValidationErrors {
  const errors: RegisterRequestValidationErrors = {};
  const fullName = values.fullName.trim();
  const username = values.username.trim();
  const email = values.email.trim();
  const phone = values.phone?.trim() ?? '';
  const department = values.department?.trim() ?? '';

  if (fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (fullName.length > 150) {
    errors.fullName = 'Full name must be 150 characters or fewer.';
  }

  if (!usernamePattern.test(username)) {
    errors.username =
      'Use 3-64 letters, numbers, dots, underscores, or hyphens.';
  }

  if (!emailPattern.test(email)) {
    errors.email = 'Enter a valid email address.';
  } else if (email.length > 150) {
    errors.email = 'Email must be 150 characters or fewer.';
  }

  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (values.password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.';
  }

  if (phone.length > 32) {
    errors.phone = 'Phone must be 32 characters or fewer.';
  }

  if (department.length > 100) {
    errors.department = 'Department must be 100 characters or fewer.';
  }

  if (!allowedRoles.includes(values.requestedRole)) {
    errors.requestedRole = 'Choose Employee or Technician.';
  }

  return errors;
}

export function hasRegisterRequestValidationErrors(
  errors: RegisterRequestValidationErrors
) {
  return Boolean(
    errors.fullName ||
      errors.username ||
      errors.email ||
      errors.password ||
      errors.phone ||
      errors.department ||
      errors.requestedRole
  );
}
