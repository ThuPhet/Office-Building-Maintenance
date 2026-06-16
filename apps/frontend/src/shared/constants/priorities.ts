import type { BadgeVariant } from '@/shared/ui/badge';

export const PRIORITY_DEFINITIONS = {
  CRIT: {
    label: 'Critical',
    variant: 'danger'
  },
  HIGH: {
    label: 'High',
    variant: 'warning'
  },
  MED: {
    label: 'Medium',
    variant: 'info'
  },
  LOW: {
    label: 'Low',
    variant: 'neutral'
  },
  PLAN: {
    label: 'Planned',
    variant: 'primary'
  }
} as const satisfies Record<string, { label: string; variant: BadgeVariant }>;

export type PriorityCode = keyof typeof PRIORITY_DEFINITIONS;

export function ensurePriorityCode(value: string): asserts value is PriorityCode {
  if (!(value in PRIORITY_DEFINITIONS)) {
    throw new Error(`Unknown priority code: ${value}`);
  }
}

export function getPriorityLabel(code: string) {
  ensurePriorityCode(code);

  return PRIORITY_DEFINITIONS[code].label;
}

export function getPriorityVariant(code: string) {
  ensurePriorityCode(code);

  return PRIORITY_DEFINITIONS[code].variant;
}
