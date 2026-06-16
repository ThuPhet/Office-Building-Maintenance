import { forwardRef, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/shared/utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  errorText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { className, errorText, helperText, id, label, ...props },
    ref
  ) {
    return (
      <label className="ui-field" htmlFor={id}>
        {label ? <span className="ui-field__label">{label}</span> : null}
        <textarea
          className={cn('ui-textarea', errorText && 'is-error', className)}
          id={id}
          ref={ref}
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
);
