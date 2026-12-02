import { Icon } from '../../../ui/Icon/Icon';
import { CircleHelp, Sparkles } from '../../../ui/icons';
import styles from '../BixCompanion.module.css';

/** Route planning: a small map card with a route line, shown beside the thinking sprite. Plain shapes only. */
export function RoutePlanningCard() {
  return (
    <svg className={styles.mapCard} viewBox="0 0 48 36" width="48" height="36" aria-hidden="true" focusable="false" data-expression="route-planning">
      <rect x="1" y="1" width="46" height="34" rx="6" fill="#FAF7F2" stroke="#111" strokeWidth="2" />
      <polyline points="8,27 18,27 18,14 32,14 32,22 40,22" fill="none" stroke="#111" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points="8,27 18,27 18,14 32,14 32,22 40,22" fill="none" stroke="#2FD6E6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="40" cy="22" r="3" fill="#FF9F4A" stroke="#111" strokeWidth="1.5" />
    </svg>
  );
}

/** Floor transition: a lift door (two plain panels) behind the flying sprite, which the container moves vertically. */
export function LiftDoor() {
  return (
    <span className={styles.lift} aria-hidden="true" data-expression="floor-transition">
      <span className={styles.liftPanel} />
      <span className={styles.liftPanel} />
    </span>
  );
}

/** Curious: a question mark and a sparkle beside the slightly tilted friendly wave. */
export function CuriousAccent() {
  return (
    <span className={styles.curious} aria-hidden="true" data-expression="curious">
      <Icon icon={CircleHelp} />
      <Icon icon={Sparkles} />
    </span>
  );
}
