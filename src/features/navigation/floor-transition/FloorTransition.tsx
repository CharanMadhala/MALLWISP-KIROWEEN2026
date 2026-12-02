import { BixSprite } from '../../../ui/BixSprite/BixSprite';
import styles from './FloorTransition.module.css';
import type { FloorTransitionModel } from './transition';

/**
 * Panel-local lift scene: the doors close, Bix rises or descends, the doors open on the new floor and the label changes.
 * It plays after the floor change is confirmed, sits inside the panel, never takes pointer events and is static under
 * reduced motion (doors open, new floor shown). Lazy-loaded.
 */
export default function FloorTransition({ fromName, toName, direction }: FloorTransitionModel) {
  return (
    <div className={`${styles.lift} ${direction === 'up' ? styles.up : styles.down}`} data-testid="floor-transition" data-direction={direction}>
      <div className={styles.shaft} aria-hidden="true">
        <span className={`${styles.door} ${styles.left}`} />
        <span className={`${styles.door} ${styles.right}`} />
        <span className={styles.bix}>
          <BixSprite pose="flying" size={56} surface="night" decorative />
        </span>
      </div>
      <p className={styles.labels} role="status">
        <span className={styles.from} aria-hidden="true">
          {fromName}
        </span>
        <span className={styles.to}>Now on {toName}</span>
      </p>
    </div>
  );
}
