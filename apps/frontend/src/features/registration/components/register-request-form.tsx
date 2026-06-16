import { FormEvent, type ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';

import { useRegisterRequest } from '@/features/registration/hooks/use-register-request';
import type {
  RegisterRequestPayload,
  RegisterRequestResponse
} from '@/features/registration/types/registration.types';
import {
  hasRegisterRequestValidationErrors,
  validateRegisterRequest,
  type RegisterRequestValidationErrors
} from '@/features/registration/validation/register-request.schema';
import { ApiClientError } from '@/shared/lib/api-client';

const initialValues: RegisterRequestPayload = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  phone: '',
  department: '',
  requestedRole: 'EMPLOYEE'
};

interface RegisterRequestFormProps {
  onSuccess: (response: RegisterRequestResponse) => void;
}

export function RegisterRequestForm({ onSuccess }: RegisterRequestFormProps) {
  const [values, setValues] =
    useState<RegisterRequestPayload>(initialValues);
  const [fieldErrors, setFieldErrors] =
    useState<RegisterRequestValidationErrors>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegisterRequest();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateRegisterRequest(values);
    setFieldErrors(nextErrors);
    setGlobalError(null);

    if (hasRegisterRequestValidationErrors(nextErrors)) {
      return;
    }

    try {
      const response = await registerMutation.mutateAsync({
        fullName: values.fullName.trim(),
        username: values.username.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        phone: values.phone?.trim() || undefined,
        department: values.department?.trim() || undefined,
        requestedRole: values.requestedRole
      });

      setValues(initialValues);
      onSuccess(response);
    } catch (error) {
      const field = getConflictField(error);

      if (field) {
        setFieldErrors((current) => ({
          ...current,
          [field]: 'This value is already in use.'
        }));
        return;
      }

      setGlobalError(
        error instanceof Error
          ? error.message
          : 'Unable to submit registration request.'
      );
    }
  }

  return (
    <form className="login-form registration-form" onSubmit={handleSubmit} noValidate>
      <div className="login-form__header">
        <h2>Request access</h2>
        <p>
          Submit your FacilityOS account details for manager approval before
          sign-in is enabled.
        </p>
      </div>

      {globalError ? (
        <div className="auth-form__error" role="alert">
          {globalError}
        </div>
      ) : null}

      <RegistrationField
        autoComplete="name"
        errorText={fieldErrors.fullName}
        icon={<UserIcon />}
        id="fullName"
        label="Full name"
        onChange={(value) =>
          setValues((current) => ({ ...current, fullName: value }))
        }
        placeholder="Full name"
        required
        value={values.fullName}
      />

      <div className="registration-form__grid">
        <RegistrationField
          autoComplete="username"
          errorText={fieldErrors.username}
          helperText="Use 3-64 letters, numbers, dots, underscores, or hyphens."
          icon={<AtSignIcon />}
          id="username"
          label="Username"
          onChange={(value) =>
            setValues((current) => ({ ...current, username: value }))
          }
          placeholder="Username"
          required
          value={values.username}
        />

        <RegistrationField
          autoComplete="email"
          errorText={fieldErrors.email}
          icon={<MailIcon />}
          id="email"
          label="Email"
          onChange={(value) =>
            setValues((current) => ({ ...current, email: value }))
          }
          placeholder="Email"
          required
          type="email"
          value={values.email}
        />
      </div>

      <RegistrationField
        autoComplete="new-password"
        errorText={fieldErrors.password}
        icon={<LockIcon />}
        id="password"
        label="Password"
        onChange={(value) =>
          setValues((current) => ({ ...current, password: value }))
        }
        placeholder="Password"
        required
        trailingAction={
          <button
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="login-form__icon-button"
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? <EyeIcon /> : <EyeOffIcon />}
          </button>
        }
        type={showPassword ? 'text' : 'password'}
        value={values.password}
      />

      <div className="registration-form__grid">
        <RegistrationField
          errorText={fieldErrors.phone}
          icon={<PhoneIcon />}
          id="phone"
          label="Phone"
          onChange={(value) =>
            setValues((current) => ({ ...current, phone: value }))
          }
          placeholder="Phone"
          value={values.phone}
        />

        <RegistrationField
          errorText={fieldErrors.department}
          icon={<DepartmentIcon />}
          id="department"
          label="Department"
          onChange={(value) =>
            setValues((current) => ({ ...current, department: value }))
          }
          placeholder="Department"
          value={values.department}
        />
      </div>

      <label className="login-form__field" htmlFor="requestedRole">
        <span>Requested role</span>
        <span className="login-form__control login-form__control--select">
          <RoleIcon />
          <select
            aria-describedby={
              fieldErrors.requestedRole ? 'requestedRole-error' : undefined
            }
            aria-invalid={Boolean(fieldErrors.requestedRole)}
            id="requestedRole"
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                requestedRole: event.target.value as RegisterRequestPayload['requestedRole']
              }))
            }
            required
            value={values.requestedRole}
          >
            <option value="EMPLOYEE">Employee</option>
            <option value="TECHNICIAN">Technician</option>
          </select>
        </span>
        {fieldErrors.requestedRole ? (
          <span className="login-form__error" id="requestedRole-error">
            {fieldErrors.requestedRole}
          </span>
        ) : null}
      </label>

      <button
        className="login-form__submit"
        disabled={registerMutation.isPending}
        type="submit"
      >
        <span>
          {registerMutation.isPending ? 'Submitting...' : 'Submit request'}
        </span>
        <ArrowRightIcon />
      </button>

      <p className="login-form__support">
        Already approved? <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}

interface RegistrationFieldProps {
  autoComplete?: string;
  errorText?: string;
  helperText?: string;
  icon: ReactNode;
  id: string;
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  trailingAction?: ReactNode;
  type?: string;
  value?: string;
}

function RegistrationField({
  autoComplete,
  errorText,
  helperText,
  icon,
  id,
  label,
  onChange,
  placeholder,
  required,
  trailingAction,
  type = 'text',
  value = ''
}: RegistrationFieldProps) {
  return (
    <label className="login-form__field" htmlFor={id}>
      <span>{label}</span>
      <span className="login-form__control">
        {icon}
        <input
          aria-describedby={errorText ? `${id}-error` : undefined}
          aria-invalid={Boolean(errorText)}
          autoComplete={autoComplete}
          id={id}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          type={type}
          value={value}
        />
        {trailingAction}
      </span>
      {errorText ? (
        <span className="login-form__error" id={`${id}-error`}>
          {errorText}
        </span>
      ) : helperText ? (
        <span className="registration-form__helper">{helperText}</span>
      ) : null}
    </label>
  );
}

function getConflictField(error: unknown): 'username' | 'email' | null {
  if (!(error instanceof ApiClientError) || error.status !== 409) {
    return null;
  }

  const details = error.details;

  if (
    typeof details === 'object' &&
    details !== null &&
    'field' in details &&
    (details.field === 'username' || details.field === 'email')
  ) {
    return details.field;
  }

  return null;
}

function UserIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M20 21a8 8 0 0 0-16 0" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function AtSignIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M4 6h16v12H4z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="m4 7 8 6 8-6" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M6 10h12v10H6z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M8 10V8a4 4 0 1 1 8 0v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M12 14v2" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1A19.4 19.4 0 0 1 5.2 13 19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function DepartmentIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M4 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M17 9h1a2 2 0 0 1 2 2v10M8 7h5M8 11h5M8 15h5M9 21v-3h3v3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function RoleIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M9 11 12 8l3 3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M4 7h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="m3 3 18 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M10.7 10.7a2 2 0 0 0 2.6 2.6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      <path d="M9.1 5.4A10.7 10.7 0 0 1 12 5c5 0 8.5 4.2 9.5 6-.4.7-1.2 1.8-2.4 2.9M6.6 6.6C4.5 8 3.2 10 2.5 11c1 1.8 4.5 6 9.5 6 1.2 0 2.3-.2 3.3-.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}
