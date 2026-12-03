import type { ProductMatch } from '../../domain/discovery';
import { formatRupees } from '../../domain/discovery';
import { Badge } from '../../ui/Badge/Badge';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { Check, GitCompare, MapPin } from '../../ui/icons';
import { attributeLabel, GRADE_LABEL } from './format';
import styles from './DiscoverScreen.module.css';
import { PhotoCredit, ProductPhoto } from './ProductPhoto';
import type { ProductPhotoEntry } from './product-photos';

interface ProductTileProps {
  match: ProductMatch;
  itemName: string;
  chosen: boolean;
  comparing: boolean;
  /** Names of other items whose chosen product comes from this store. */
  sameStoreAs: readonly string[];
  onToggleCompare: () => void;
  onChoose: () => void;
  /** The approved photo for this product, if any (S11). */
  photo?: ProductPhotoEntry | undefined;
}

/**
 * One minimal product tile (decision 0005). The tile is a static card, so the compare toggle and the Choose
 * button are the only press surfaces and no press component sits inside another.
 */
export function ProductTile({ match, itemName, chosen, comparing, sameStoreAs, onToggleCompare, onChoose, photo }: ProductTileProps) {
  const { product, store } = match;
  const attributes = Object.entries(product.attributes);
  return (
    <article className={styles.tile} data-product-id={product.id}>
      <Card selected={chosen}>
        <ProductPhoto photo={photo} brand={product.brand} category={product.category} colour={product.attributes['colour']} />
        <h3 className={styles.name}>{product.name}</h3>
        <div className={styles.line}>
          <span className={styles.price}>{formatRupees(product.priceInr)}</span>
          <span className={styles.where}>
            {product.floor} · {store.name}
          </span>
        </div>
        <span className={styles.demo}>Demo price</span>
        <div className={styles.badges}>
          <Badge variant={match.badge === 'exact' ? 'ok' : 'warning'}>{GRADE_LABEL[match.badge]}</Badge>
          {chosen ? (
            <Badge variant="accent">
              <Icon icon={Check} />
              Chosen
            </Badge>
          ) : null}
        </div>
        {sameStoreAs.length > 0 ? <p className={styles.same}>Same store as {sameStoreAs.join(', ')}</p> : null}
        <details className={styles.details}>
          <summary>Details ▾</summary>
          {attributes.length > 0 ? (
            <p>
              {[product.subcategory, ...attributes.map(([key, value]) => `${attributeLabel(key)} ${value}`)]
                .filter((part): part is string => part !== undefined)
                .join(', ')}
            </p>
          ) : null}
          <p>{match.reason}</p>
          <PhotoCredit photo={photo} />
        </details>
        <div className={styles.acts}>
          <Button
            size="sm"
            iconOnly
            selected={comparing}
            aria-pressed={comparing}
            aria-label={`Compare ${product.name}`}
            leadingIcon={<Icon icon={GitCompare} />}
            onClick={onToggleCompare}
          />
          <Button
            size="sm"
            variant={chosen ? 'primary' : 'secondary'}
            aria-pressed={chosen}
            aria-label={
              chosen
                ? `Chosen: ${product.name} for ${itemName}. Press to remove the choice`
                : `Choose ${product.name} for ${itemName}`
            }
            leadingIcon={<Icon icon={chosen ? Check : MapPin} />}
            onClick={onChoose}
          >
            {chosen ? 'Chosen' : 'Choose'}
          </Button>
        </div>
      </Card>
    </article>
  );
}
