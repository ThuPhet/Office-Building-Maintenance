import { useRef, useState } from 'react';

import { formatFileSize } from '@/shared/lib/format';
import { validateFiles } from '@/shared/lib/upload-validation';

import { Button } from './button';

interface FilePickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  errorText?: string;
  disabled?: boolean;
  title?: string;
  helperText?: string;
}

export function FilePicker({
  disabled = false,
  errorText,
  files,
  helperText = 'Up to 3 images, JPG/PNG, max 5MB each',
  onChange,
  title = 'Upload current status photo'
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | undefined>();
  const displayedError = errorText ?? localError;

  function addFiles(nextFiles: FileList | null) {
    if (disabled || !nextFiles) {
      return;
    }

    const merged = [...files, ...Array.from(nextFiles)];
    const error = validateFiles(merged);

    if (error) {
      setLocalError(error);
      return;
    }

    setLocalError(undefined);
    onChange(merged);

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  return (
    <div className="file-picker">
      <label
        className="file-picker__dropzone"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          addFiles(event.dataTransfer.files);
        }}
      >
        <input
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          className="file-picker__input"
          disabled={disabled}
          multiple
          onChange={(event) => addFiles(event.target.files)}
          ref={inputRef}
          type="file"
        />
        <span className="file-picker__icon" aria-hidden="true">
          +
        </span>
        <span>{title}</span>
        <small>{helperText}</small>
      </label>

      {displayedError ? (
        <span className="ui-field__error">{displayedError}</span>
      ) : null}

      {files.length > 0 ? (
        <ul className="file-picker__list" aria-label="Selected files">
          {files.map((file) => (
            <li key={`${file.name}-${file.lastModified}`}>
              <span>
                {file.name}
                <small>{formatFileSize(file.size)}</small>
              </span>
              <Button
                disabled={disabled}
                onClick={() =>
                  onChange(files.filter((item) => item !== file))
                }
                type="button"
                variant="ghost"
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
