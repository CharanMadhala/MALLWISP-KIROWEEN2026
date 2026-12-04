import { useEffect, useMemo, useState } from 'react';
import { picksFor } from '../../domain/discovery';
import type { Catalogue, StorePick } from '../../domain/discovery';
import { EXAMPLE_TRIP_STORE_IDS } from '../../domain/shopping/example-trip';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Checkbox } from '../../ui/Checkbox/Checkbox';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowRight, RefreshCw, TriangleAlert } from '../../ui/icons';
import { Loader } from '../../ui/Loader/Loader';
import { Notice } from '../../ui/Notice/Notice';
import { loadCatalogue } from '../discover/catalogue';
import styles from './ExampleTripSheet.module.css';

export interface ExampleTripSheetProps {
  onUse: (picks: readonly StorePick[]) => void;
  onClose: () => void;
}

/**
 * S12: the "Example trip" pop-up. Lists the trip's stores as a checklist, lowest floor first, all ticked. A store
 * that sells demo products becomes "Items from <store>" (picked in Discover); the others become stops to visit.
 * Loaded on demand, so it adds nothing to the first screen.
 */
export default function ExampleTripSheet({ onUse, onClose }: ExampleTripSheetProps) {
  const [catalogue, setCatalogue] = useState<Catalogue | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<readonly string[]>(EXAMPLE_TRIP_STORE_IDS);

  useEffect(() => {
    let current = true;
    loadCatalogue().then(
      (loaded) => {
        if (current) setCatalogue(loaded);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const stores = useMemo(() => {
    if (catalogue === undefined) return [];
    const order = (floor: string) => catalogue.floors?.get(floor)?.order ?? Number.MAX_SAFE_INTEGER;
    return [...picksFor(catalogue, EXAMPLE_TRIP_STORE_IDS)].sort((a, b) => order(a.floor) - order(b.floor));
  }, [catalogue]);

  if (failed) {
    return (
      <div className={styles.sheet}>
        <Notice variant="error" icon={<Icon icon={TriangleAlert} />} title="The store list did not load">
          Try again.
        </Notice>
        <div className={styles.row}>
          <Button
            variant="primary"
            leadingIcon={<Icon icon={RefreshCw} />}
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }
  if (catalogue === undefined) return <Loader label="Loading the stores" />;

  const all = stores.length > 0 && stores.every((store) => picked.includes(store.id));
  const chosen = stores.filter((store) => picked.includes(store.id));

  return (
    <div className={styles.sheet}>
      <h2 className="title">Example trip</h2>
      <p className="body-sm">One store on every floor, lowest floor first. Untick any store you want to leave out.</p>
      <Checkbox
        label={`All ${String(stores.length)} stores`}
        checked={all}
        onChange={(event) => {
          setPicked(event.target.checked ? stores.map((store) => store.id) : []);
        }}
      />
      <ul className={styles.list} aria-label="Stores in the example trip">
        {stores.map((store) => (
          <li key={store.id} className={styles.item}>
            <Checkbox
              label={store.name}
              checked={picked.includes(store.id)}
              aria-describedby={`trip-${store.id}`}
              onChange={(event) => {
                const on = event.target.checked;
                setPicked((current) => (on ? [...current, store.id] : current.filter((id) => id !== store.id)));
              }}
            />
            <span id={`trip-${store.id}`} className={styles.detail}>
              <Badge>{store.floor}</Badge>
              {store.restaurant || store.productCount === 0
                ? 'A stop to visit'
                : `Pick from ${String(store.productCount)} demo products on the next screens`}
            </span>
          </li>
        ))}
      </ul>
      <div className={styles.row}>
        <Button
          variant="primary"
          blocked={chosen.length === 0}
          trailingIcon={<Icon icon={ArrowRight} />}
          onClick={() => {
            if (chosen.length > 0) onUse(chosen);
          }}
        >
          Use these stores
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
