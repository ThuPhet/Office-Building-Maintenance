import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export async function expectNoSeriousOrCriticalA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const seriousOrCritical = results.violations.filter((violation) =>
    ['serious', 'critical'].includes(violation.impact ?? '')
  );

  expect(seriousOrCritical).toEqual([]);
}
