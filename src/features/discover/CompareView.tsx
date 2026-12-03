import type { ProductMatch } from '../../domain/discovery';
import { formatRupees } from '../../domain/discovery';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Icon } from '../../ui/Icon/Icon';
import { Check, MapPin, X } from '../../ui/icons';
import { attributeLabel, GRADE_LABEL } from './format';
import styles from './DiscoverScreen.module.css';

interface CompareViewProps {
  matches: readonly ProductMatch[];
  itemName: string;
  chosenProductIds: readonly string[];
  onChoose: (productId: string) => void;
  onClose: () => void;
}

/** Attribute keys of the compared products, in first-seen order. */
function attributeKeys(matches: readonly ProductMatch[]): string[] {
  const keys: string[] = [];
  for (const { product } of matches) {
    for (const key of Object.keys(product.attributes)) if (!keys.includes(key)) keys.push(key);
  }
  return keys;
}

function differs(values: readonly (string | undefined)[]): boolean {
  return new Set(values).size > 1;
}

/** Side-by-side comparison. A row where the products differ says so in text as well as with a tint. */
export function CompareView({ matches, itemName, chosenProductIds, onChoose, onClose }: CompareViewProps) {
  const keys = attributeKeys(matches);
  const rows: { label: string; values: (string | undefined)[] }[] = [
    { label: 'Price', values: matches.map((m) => formatRupees(m.product.priceInr)) },
    { label: 'Store', values: matches.map((m) => m.store.name) },
    { label: 'Floor', values: matches.map((m) => m.product.floor) },
    { label: 'Brand', values: matches.map((m) => m.product.brand) },
    ...keys.map((key) => ({ label: attributeLabel(key), values: matches.map((m) => m.product.attributes[key]) })),
  ];
  return (
    <section className={styles.compare} aria-label={`Comparing ${itemName}`}>
      <div className={styles.compareHead}>
        <h2 className="title">
          Comparing {matches.length} for {itemName}
        </h2>
        <Button variant="ghost" size="sm" leadingIcon={<Icon icon={X} />} onClick={onClose}>
          Close
        </Button>
      </div>
      <div className={styles.compareScroll}>
        <table className={styles.compareTable}>
          <caption className={styles.srOnly}>Side by side comparison for {itemName}. Demo prices.</caption>
          <thead>
            <tr>
              <td />
              {matches.map((match) => (
                <th scope="col" key={match.product.id}>
                  {match.product.name}
                  <span className={styles.compareBadge}>
                    <Badge variant={match.badge === 'exact' ? 'ok' : 'warning'}>{GRADE_LABEL[match.badge]}</Badge>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const different = differs(row.values);
              return (
                <tr key={row.label} className={different ? styles.differs : undefined}>
                  <th scope="row">
                    {row.label}
                    {different ? <span className={styles.differsHint}>Differs</span> : null}
                  </th>
                  {row.values.map((value, index) => (
                    <td key={matches[index]?.product.id ?? index}>{value ?? '—'}</td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td />
              {matches.map((match) => {
                const chosen = chosenProductIds.includes(match.product.id);
                return (
                  <td key={match.product.id}>
                    <Button
                      size="sm"
                      variant={chosen ? 'primary' : 'secondary'}
                      aria-pressed={chosen}
                      aria-label={
                        chosen
                          ? `Chosen: ${match.product.name}. Press to remove the choice`
                          : `Choose ${match.product.name} for ${itemName}`
                      }
                      leadingIcon={<Icon icon={chosen ? Check : MapPin} />}
                      onClick={() => {
                        onChoose(match.product.id);
                      }}
                    >
                      {chosen ? 'Chosen' : 'Choose'}
                    </Button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="body-sm">All prices are demonstration prices. Availability is not live.</p>
    </section>
  );
}
