import { cn } from '@/shared/utils/cn';

interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({
  className,
  lines = 3
}: LoadingSkeletonProps) {
  return (
    <div className={cn('loading-skeleton', className)}>
      {Array.from({ length: lines }, (_, index) => (
        <span className="loading-skeleton__line" key={index} />
      ))}
    </div>
  );
}
