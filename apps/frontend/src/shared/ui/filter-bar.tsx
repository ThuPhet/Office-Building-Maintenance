import type { HTMLAttributes, PropsWithChildren } from 'react';

import { cn } from '@/shared/utils/cn';

interface FilterBarProps
  extends PropsWithChildren,
    HTMLAttributes<HTMLDivElement> {}

export function FilterBar({ children, className, ...props }: FilterBarProps) {
  return (
    <div className={cn('filter-bar', className)} {...props}>
      {children}
    </div>
  );
}
