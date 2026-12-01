import { Tabs } from '../../../ui/Tabs/Tabs';
import { sideViewSlabs } from './floor-visibility';
import styles from './FloorSideView.module.css';
import type { FloorId, MapFloor } from './types';

interface FloorSideViewProps {
  floors: readonly MapFloor[];
  activeFloor: FloorId;
  /** Floors that contain selected stores. */
  stopFloors: readonly FloorId[];
  onActiveFloorChange: (floor: FloorId) => void;
}

/** DOM floor controls: the S0b tabs, plus a stack of slab buttons (top floor first) for the multi-floor side view. */
export function FloorSideTabs({ floors, activeFloor, onActiveFloorChange }: Omit<FloorSideViewProps, 'stopFloors'>) {
  return (
    <Tabs
      ariaLabel="Floor"
      idPrefix="map-floor"
      items={floors.map((f) => ({ id: f.id, label: f.id }))}
      selectedId={activeFloor}
      onChange={onActiveFloorChange}
    />
  );
}

export function FloorSideView({ floors, activeFloor, stopFloors, onActiveFloorChange }: FloorSideViewProps) {
  const slabs = [...sideViewSlabs(floors, activeFloor, stopFloors)].reverse();
  const nameOf = new Map(floors.map((f) => [f.id, f.name]));
  return (
    <ol className={styles.stack} aria-label="Floors, top floor first">
      {slabs.map((s) => (
        <li key={s.floor}>
          <button
            type="button"
            className={styles.slab}
            data-active={s.active ? 'true' : undefined}
            style={{ opacity: s.opacity }}
            aria-pressed={s.active}
            // The name starts with the visible text (code, then "has stops") so it satisfies WCAG 2.5.3 label in name.
            aria-label={`${s.floor}${s.hasStops ? ' has stops' : ''}, ${nameOf.get(s.floor) ?? s.floor}`}
            onClick={() => onActiveFloorChange(s.floor)}
          >
            <span className={styles.code}>{s.floor}</span>
            {s.hasStops ? (
              <>
                {' '}
                <span className={styles.stops}>has stops</span>
              </>
            ) : null}
          </button>
        </li>
      ))}
    </ol>
  );
}
