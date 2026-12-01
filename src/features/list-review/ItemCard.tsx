import { isUnmatched } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { Badge } from '../../ui/Badge/Badge';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { ChevronRight } from '../../ui/icons';
import { brandsLabel, formatRupees } from './format';
import styles from './ListScreen.module.css';

interface ItemCardProps {
  item: ShoppingItem;
  selected: boolean;
  onSelect: () => void;
}

/** One entry of the list. The card is the single press surface; the badges are plain text. */
export function ItemCard({ item, selected, onSelect }: ItemCardProps) {
  const brands = brandsLabel(item.brands);
  return (
    <Card variant="interactive" selected={selected} onClick={onSelect}>
      <span className={styles.cardHead}>
        <b>{item.name}</b>
        <Icon icon={ChevronRight} />
      </span>
      <span className={styles.badges}>
        {item.budgetRupees !== undefined ? (
          <Badge variant="accent">{formatRupees(item.budgetRupees)}</Badge>
        ) : (
          <Badge variant="warning">No budget</Badge>
        )}
        {brands !== '' ? <Badge>{brands}</Badge> : null}
        {item.useCase !== undefined && item.useCase !== '' ? <Badge>{item.useCase.charAt(0).toUpperCase() + item.useCase.slice(1)}</Badge> : null}
        {isUnmatched(item) ? <Badge variant="warning">Note only</Badge> : null}
        {item.flagged && !isUnmatched(item) ? <Badge>Best guess</Badge> : null}
      </span>
    </Card>
  );
}
