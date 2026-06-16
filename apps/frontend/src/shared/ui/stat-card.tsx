import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/shared/utils/cn';

type StatCardVariant = 'default' | 'warning' | 'danger';

interface StatCardProps {
  title: string;
  value: ReactNode;
  description?: string;
  to?: string;
  actionLabel?: string;
  variant?: StatCardVariant;
}

export function StatCard({
  actionLabel = 'View details',
  description,
  title,
  to,
  value,
  variant = 'default'
}: StatCardProps) {
  const content = (
    <>
      <span className="stat-card__title">{title}</span>
      <strong className="stat-card__value">{value}</strong>
      {description ? <span className="stat-card__description">{description}</span> : null}
      {to ? <span className="stat-card__action">{actionLabel}</span> : null}
    </>
  );

  if (to) {
    return (
      <Link className={cn('stat-card', `stat-card--${variant}`)} to={to}>
        {content}
      </Link>
    );
  }

  return <div className={cn('stat-card', `stat-card--${variant}`)}>{content}</div>;
}
