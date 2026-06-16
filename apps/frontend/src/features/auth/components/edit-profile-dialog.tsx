import { FormEvent, useEffect, useState } from 'react';

import { useUpdateProfile } from '@/features/auth/hooks/use-update-profile';
import {
  hasProfileValidationErrors,
  validateProfileUpdate
} from '@/features/auth/validation/profile.schema';
import type { TechnicianProfile } from '@/features/technicians/types/technician.types';
import { ApiClientError } from '@/shared/lib/api-client';
import { Button, Input } from '@/shared/ui';

interface EditProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TechnicianProfile['profile'];
}

export function EditProfileDialog({
  isOpen,
  onClose,
  profile
}: EditProfileDialogProps) {
  const [values, setValues] = useState({
    fullName: profile.fullName,
    phone: profile.phone ?? ''
  });
  const [errors, setErrors] = useState(validateProfileUpdate(values));
  const mutation = useUpdateProfile();
  const resetMutation = mutation.reset;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const nextValues = {
      fullName: profile.fullName,
      phone: profile.phone ?? ''
    };

    setValues(nextValues);
    setErrors(validateProfileUpdate(nextValues));
    resetMutation();
  }, [isOpen, profile.fullName, profile.phone, resetMutation]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateProfileUpdate(values);
    setErrors(nextErrors);

    if (hasProfileValidationErrors(nextErrors)) {
      return;
    }

    await mutation.mutateAsync({
      fullName: values.fullName,
      phone: values.phone.trim() || null
    });
    onClose();
  }

  return (
    <div className="profile-dialog-backdrop">
      <form
        aria-labelledby="edit-profile-title"
        className="profile-dialog"
        onSubmit={handleSubmit}
        role="dialog"
      >
        <header>
          <h2 id="edit-profile-title">Edit Profile Info</h2>
          <button aria-label="Close profile dialog" onClick={onClose} type="button">
            x
          </button>
        </header>
        <div className="profile-dialog__body">
          <Input
            errorText={errors.fullName}
            id="profile-full-name"
            label="Full Name"
            onChange={(event) => {
              setValues((current) => ({
                ...current,
                fullName: event.target.value
              }));
              setErrors((current) => ({ ...current, fullName: undefined }));
            }}
            value={values.fullName}
          />
          <Input
            errorText={errors.phone}
            id="profile-phone"
            label="Phone Number"
            onChange={(event) => {
              setValues((current) => ({
                ...current,
                phone: event.target.value
              }));
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
            value={values.phone}
          />
          {mutation.isError ? (
            <p className="profile-form-message is-error">
              {mutation.error instanceof ApiClientError
                ? mutation.error.message
                : 'Profile could not be updated.'}
            </p>
          ) : null}
        </div>
        <footer>
          <Button onClick={onClose} type="button" variant="ghost">
            Cancel
          </Button>
          <Button isLoading={mutation.isPending} type="submit">
            Save Profile
          </Button>
        </footer>
      </form>
    </div>
  );
}
