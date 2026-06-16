import type { HTMLAttributes, PropsWithChildren } from 'react';

import { cn } from '@/shared/utils/cn';

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

interface BadgeProps
  extends PropsWithChildren,
    HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  children,
  className,
  variant = 'neutral',
  ...props
}: BadgeProps) {
  return (
    <span className={cn('ui-badge', `ui-badge--${variant}`, className)} {...props}>
      {children}
    </span>
  );
}
