import { useCallback, useSyncExternalStore } from 'react';

const PHONE_QUERY = '(max-width: 820px)';

/** True at phone width. Re-renders when the window crosses the breakpoint. Static renders (tests) are not phones. */
export function useIsPhone(): boolean {
  const subscribe = useCallback((notify: () => void) => {
    if (typeof window.matchMedia !== 'function') return () => undefined;
    const query = window.matchMedia(PHONE_QUERY);
    query.addEventListener('change', notify);
    return () => {
      query.removeEventListener('change', notify);
    };
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}
