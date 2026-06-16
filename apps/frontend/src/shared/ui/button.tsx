import {
  forwardRef,
  type ButtonHTMLAttributes,
  type PropsWithChildren
} from 'react';

import { cn } from '@/shared/utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps
  extends PropsWithChildren,
    ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      className,
      disabled,
      isLoading = false,
      variant = 'primary',
      ...props
    },
    ref
  ) {
    return (
      <button
        className={cn('ui-button', `ui-button--${variant}`, className)}
        disabled={disabled || isLoading}
        ref={ref}
        {...props}
      >
        {isLoading ? 'Loading...' : children}
      </button>
    );
  }
);
