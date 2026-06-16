import type { SelectHTMLAttributes } from 'react';

import { cn } from '@/shared/utils/cn';

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  errorText?: string;
  options: SelectOption[];
}

export function Select({
  className,
  errorText,
  helperText,
  id,
  label,
  options,
  ...props
}: SelectProps) {
  return (
    <label className="ui-field" htmlFor={id}>
      {label ? <span className="ui-field__label">{label}</span> : null}
      <select
        className={cn('ui-select', errorText && 'is-error', className)}
        id={id}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {errorText ? (
        <span className="ui-field__error">{errorText}</span>
      ) : helperText ? (
        <span className="ui-field__helper">{helperText}</span>
      ) : null}
    </label>
  );
}
