import type { InputHTMLAttributes } from 'react';

import { cn } from '@/shared/utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  errorText?: string;
}

export function Input({
  className,
  errorText,
  helperText,
  id,
  label,
  ...props
}: InputProps) {
  return (
    <label className="ui-field" htmlFor={id}>
      {label ? <span className="ui-field__label">{label}</span> : null}
      <input
        className={cn('ui-input', errorText && 'is-error', className)}
        id={id}
        {...props}
      />
      {errorText ? (
        <span className="ui-field__error">{errorText}</span>
      ) : helperText ? (
        <span className="ui-field__helper">{helperText}</span>
      ) : null}
    </label>
  );
}
