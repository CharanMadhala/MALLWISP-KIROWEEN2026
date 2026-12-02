import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';

import { BixCompanion } from '../features/bix/BixCompanion';
import { AppShell } from '../ui/AppShell/AppShell';
import { Button } from '../ui/Button/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog/ConfirmDialog';
import { Footer } from '../ui/Footer/Footer';
import { Header } from '../ui/Header/Header';
import { Icon } from '../ui/Icon/Icon';
import { TriangleAlert } from '../ui/icons';
import { Stack } from '../ui/layout/Stack';
import { Notice } from '../ui/Notice/Notice';
import { ScreenTransition } from './ScreenTransition';
import { navigateWithoutPause } from './navigation-state';
import { findRouteEntry, NOT_FOUND_TITLE, stepHref } from './route-table';
import { sessionStore, useSession } from './session-store';
import { useLeaveNavigationPrompt } from './useLeaveNavigationPrompt';

const RESTORE_NOTICE = 'We could not restore your saved session, so we started a new one.';

/** Layout route: header, footer, restore notice, Start over and pause dialogs, document title and focus. */
export function RootLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const completedSteps = useSession((state) => state.completedSteps);
  const restoreNotice = useSession((state) => state.restoreNotice);
  const [startOverOpen, setStartOverOpen] = useState(false);
  const pause = useLeaveNavigationPrompt();

  const entry = findRouteEntry(pathname);
  const screenName = entry?.title ?? NOT_FOUND_TITLE;

  useEffect(() => {
    document.title = `${screenName} - MallWisp`;
  }, [screenName]);

  // After a route change, move focus to the new screen's h1 so keyboard and screen reader users keep their place.
  useEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [pathname]);

  // Header links are plain anchors. Open same-origin ones through the router so the page does not reload.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest('header a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target !== '' && anchor.target !== '_self') return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      void navigate(url.pathname + url.search + url.hash);
    }
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
    };
  }, [navigate]);

  function confirmStartOver() {
    setStartOverOpen(false);
    sessionStore.getState().reset();
    navigateWithoutPause(() => void navigate('/'));
  }

  function confirmPause() {
    sessionStore.getState().setPaused(true);
    pause.proceed();
  }

  return (
    <AppShell
      header={
        <Header
          variant={entry?.variant ?? 'light'}
          step={entry?.headerStep ?? 0}
          brandHref="/"
          stepHref={(stepNumber) => stepHref(completedSteps, stepNumber)}
          onStartOver={() => {
            setStartOverOpen(true);
          }}
        />
      }
      footer={pathname === '/navigate' ? undefined : <Footer />}
    >
      {restoreNotice ? (
        <Stack size="sm">
          <Notice variant="warning" icon={<Icon icon={TriangleAlert} />}>
            {RESTORE_NOTICE}
          </Notice>
          <div>
            <Button
              size="sm"
              onClick={() => {
                sessionStore.getState().dismissRestoreNotice();
              }}
            >
              Dismiss
            </Button>
          </div>
        </Stack>
      ) : null}
      <ScreenTransition pathname={pathname}>
        <Outlet />
      </ScreenTransition>
      <BixCompanion />
      <ConfirmDialog
        open={startOverOpen}
        title="Start over?"
        message="This clears your list and journey on this device."
        confirmLabel="Start over"
        cancelLabel="Cancel"
        onConfirm={confirmStartOver}
        onCancel={() => {
          setStartOverOpen(false);
        }}
      />
      <ConfirmDialog
        open={pause.open}
        title="Pause your journey?"
        message="You can come back and resume where you left off."
        confirmLabel="Pause"
        cancelLabel="Stay"
        onConfirm={confirmPause}
        onCancel={pause.stay}
      />
    </AppShell>
  );
}
