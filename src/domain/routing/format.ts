import { ROUTING_CONFIG } from './config';

/** Distance rounded to the nearest 10 m (design section 9). */
export function roundDistanceM(distanceM: number): number {
  const step = ROUTING_CONFIG.display.distanceRoundM;
  return Math.round(distanceM / step) * step;
}

/** Time in whole minutes, rounded up. An empty route shows 0. */
export function minutesRoundedUp(timeMs: number): number {
  return timeMs <= 0 ? 0 : Math.ceil(timeMs / 60000);
}
