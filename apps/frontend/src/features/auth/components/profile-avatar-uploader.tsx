import { ChangeEvent, KeyboardEvent, useId, useRef, useState } from 'react';

import { useUpdateAvatar } from '@/features/auth/hooks/use-update-avatar';
import { resolveApiAssetUrl } from '@/shared/lib/api-assets';
import { ApiClientError } from '@/shared/lib/api-client';
import { validateFiles } from '@/shared/lib/upload-validation';

interface ProfileAvatarUploaderProps {
  avatarUrl?: string;
  fullName: string;
}

export function ProfileAvatarUploader({
  avatarUrl,
  fullName
}: ProfileAvatarUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const mutation = useUpdateAvatar();
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const src = resolveApiAssetUrl(avatarUrl);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    setSuccessMessage('');

    if (!file) {
      return;
    }

    const fileError = validateFiles([file]);

    if (fileError) {
      setError(fileError);
      return;
    }

    try {
      await mutation.mutateAsync(file);
      setSuccessMessage('Avatar updated.');
    } catch (nextError) {
      setError(resolveAvatarError(nextError));
    }
  }

  function handleActionKeyDown(event: KeyboardEvent<HTMLLabelElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  return (
    <div className="technician-profile-avatar-uploader">
      <span className="technician-profile-avatar">
        {src ? <img alt="" src={src} /> : initials(fullName)}
      </span>
      <label
        className="technician-profile-avatar-action"
        htmlFor={inputId}
        onKeyDown={handleActionKeyDown}
        role="button"
        tabIndex={0}
      >
        {mutation.isPending ? 'Uploading...' : 'Change Photo'}
      </label>
      <input
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="technician-profile-avatar-input"
        disabled={mutation.isPending}
        id={inputId}
        onChange={handleFileChange}
        ref={inputRef}
        type="file"
      />
      <small>JPG or PNG, max 5MB.</small>
      {error ? <p className="profile-form-message is-error">{error}</p> : null}
      {successMessage ? (
        <p className="profile-form-message is-success">{successMessage}</p>
      ) : null}
    </div>
  );
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function resolveAvatarError(error: unknown) {
  if (error instanceof ApiClientError) {
    return error.message;
  }

  return error instanceof Error ? error.message : 'Avatar could not be updated.';
}
