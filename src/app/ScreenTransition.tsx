import { useState } from 'react';
import type { ReactNode } from 'react';

import styles from './ScreenTransition.module.css';

/**
 * Fades and slides the new screen in when the route changes. The wrapper is keyed by pathname, so the animation runs on
 * mount of each screen. It never sets pointer-events and the first load is not animated, so nothing waits on it.
 */
export function ScreenTransition({ pathname, children }: { pathname: string; children: ReactNode }) {
  // The first screen of a visit is not animated; every later route change is.
  const [seen, setSeen] = useState(pathname);
  const [animate, setAnimate] = useState(false);
  if (seen !== pathname) {
    setSeen(pathname);
    setAnimate(true);
  }
  return (
    <div key={pathname} className={animate ? `${styles.screen ?? ''} ${styles.enter ?? ''}` : styles.screen} data-screen-transition={animate ? 'enter' : 'none'}>
      {children}
    </div>
  );
}
