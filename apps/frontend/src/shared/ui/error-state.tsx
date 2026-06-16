import type { ReactNode } from 'react';

interface ErrorStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function ErrorState({ action, description, title }: ErrorStateProps) {
  return (
    <section className="state-card state-card--error">
      <p className="eyebrow">error state</p>
      <h2>{title}</h2>
      <p>{description}</p>
      {action ? <div>{action}</div> : null}
    </section>
  );
}
