import { PropsWithChildren } from 'react';

export function ThemeProvider({ children }: PropsWithChildren) {
  return <div data-theme="facilityos-light">{children}</div>;
}
