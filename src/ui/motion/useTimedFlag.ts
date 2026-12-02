import { useCallback, useEffect, useRef, useState } from 'react';

/** A flag that turns on when triggered and off again after `ms`. Triggering again restarts the timer. Timers are cleared on unmount. */
export function useTimedFlag(ms: number): readonly [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const trigger = useCallback(() => {
    if (timer.current !== undefined) clearTimeout(timer.current);
    setOn(true);
    timer.current = setTimeout(() => {
      setOn(false);
    }, ms);
  }, [ms]);
  useEffect(
    () => () => {
      if (timer.current !== undefined) clearTimeout(timer.current);
    },
    [],
  );
  return [on, trigger];
}
