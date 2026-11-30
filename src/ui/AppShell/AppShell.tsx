import type { ReactElement, ReactNode } from 'react';

import { Main } from '../layout/Main';
import { PageFrame } from '../layout/PageFrame';

interface AppShellProps {
  header: ReactElement;
  /** Omit for a screen without a footer, such as navigation. */
  footer?: ReactElement;
  children: ReactNode;
}

export function AppShell({ header, footer, children }: AppShellProps) {
  return (
    <PageFrame>
      {header}
      <Main>{children}</Main>
      {footer}
    </PageFrame>
  );
}
