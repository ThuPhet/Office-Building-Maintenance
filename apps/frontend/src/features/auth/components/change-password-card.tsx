import { FormEvent, useState } from 'react';

import { useChangePassword } from '@/features/auth/hooks/use-change-password';
import {
  hasPasswordValidationErrors,
  validatePasswordChange
} from '@/features/auth/validation/profile.schema';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Input } from '@/shared/ui';

const emptyValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
};

const emptyErrors: ReturnType<typeof validatePasswordChange> = {};

export function ChangePasswordCard() {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState(emptyErrors);
  const [successMessage, setSuccessMessage] = useState('');
  const mutation = useChangePassword();
  const strength = getPasswordStrength(values.newPassword);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage('');

    const nextErrors = validatePasswordChange(values);
    setErrors(nextErrors);

    if (hasPasswordValidationErrors(nextErrors)) {
      return;
    }

    await mutation.mutateAsync({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword
    });
    setValues(emptyValues);
    setErrors(validatePasswordChange(emptyValues));
    setSuccessMessage('Password updated.');
  }

  function updateField(field: keyof typeof values, value: string) {
    setValues((current) => ({
      ...current,
      [field]: value
    }));
    setErrors((current) => ({
      ...current,
      [field]: undefined
    }));
    setSuccessMessage('');
  }

  return (
    <form className="profile-panel password-panel" onSubmit={handleSubmit}>
      <header>
        <h2>Change Password</h2>
      </header>
      <div className="password-panel__body">
        <Input
          autoComplete="current-password"
          errorText={errors.currentPassword}
          id="current-password"
          label="Current Password"
          onChange={(event) => updateField('currentPassword', event.target.value)}
          type="password"
          value={values.currentPassword}
        />
        <div className="password-panel__grid">
          <div>
            <Input
              autoComplete="new-password"
              errorText={errors.newPassword}
              id="new-password"
              label="New Password"
              onChange={(event) => updateField('newPassword', event.target.value)}
              type="password"
              value={values.newPassword}
            />
            <div className="password-strength">
              <span>
                <span style={{ width: `${strength.percent}%` }} />
              </span>
              {values.newPassword ? (
                <strong className={`is-${strength.tone}`}>
                  {strength.label}
                </strong>
              ) : null}
            </div>
          </div>
          <Input
            autoComplete="new-password"
            errorText={errors.confirmPassword}
            id="confirm-password"
            label="Confirm New Password"
            onChange={(event) => updateField('confirmPassword', event.target.value)}
            type="password"
            value={values.confirmPassword}
          />
        </div>
        {mutation.isError ? (
          <p className="profile-form-message is-error">
            {mutation.error instanceof ApiClientError
              ? mutation.error.message
              : 'Password could not be updated.'}
          </p>
        ) : null}
        {successMessage ? (
          <p className="profile-form-message is-success">{successMessage}</p>
        ) : null}
      </div>
      <footer>
        <Button
          onClick={() => {
            setValues(emptyValues);
            setErrors(emptyErrors);
            setSuccessMessage('');
            mutation.reset();
          }}
          type="button"
          variant="ghost"
        >
          Cancel
        </Button>
        <Button isLoading={mutation.isPending} type="submit">
          Update Password
        </Button>
      </footer>
    </form>
  );
}

function getPasswordStrength(value: string) {
  let score = 0;

  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score >= 4) {
    return { label: 'Strong', percent: 66, tone: 'strong' };
  }

  if (score >= 2) {
    return { label: 'Medium', percent: 42, tone: 'medium' };
  }

  return { label: 'Weak', percent: value ? 20 : 0, tone: 'weak' };
}
