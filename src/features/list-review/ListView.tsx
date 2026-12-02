import type { ReactNode } from 'react';
import { MAX_ITEMS } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { BixSprite } from '../../ui/BixSprite/BixSprite';
import { Button } from '../../ui/Button/Button';
import { Card } from '../../ui/Card/Card';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowLeft, ArrowRight, Info, Plus } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Row } from '../../ui/layout/Row';
import { Notice } from '../../ui/Notice/Notice';
import { Sheet } from '../../ui/Sheet/Sheet';
import { ItemCard } from './ItemCard';
import { ItemEditor } from './ItemEditor';
import type { ItemPatch } from './ItemEditor';
import styles from './ListScreen.module.css';

export interface ListViewProps {
  items: readonly ShoppingItem[];
  selectedId: string | undefined;
  /** True while an editor holds text that cannot be saved (for example an invalid budget). */
  invalid: boolean;
  /** True on phones: the editor opens as a bottom sheet instead of a side card. */
  phone: boolean;
  sheetOpen: boolean;
  usedFallback: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: ItemPatch) => void;
  onRemove: (id: string) => void;
  onValidityChange: (valid: boolean) => void;
  onAdd: () => void;
  onCloseSheet: () => void;
  onBack: () => void;
  onConfirm: () => void;
}

/** Screen 3 without state of its own, so every state can be rendered and tested. */
export function ListView(props: ListViewProps): ReactNode {
  const { items, invalid, phone } = props;
  const selected = items.find((item) => item.id === props.selectedId) ?? items[0];
  const flagged = items.filter((item) => item.flagged);
  const empty = items.length === 0;
  const blocked = invalid || empty;
  const full = items.length >= MAX_ITEMS;

  const editor =
    selected === undefined ? null : (
      <ItemEditor
        key={selected.id}
        item={selected}
        position={items.indexOf(selected) + 1}
        idPrefix={phone ? 'sheet' : 'desk'}
        onChange={(patch) => {
          props.onChange(selected.id, patch);
        }}
        onRemove={() => {
          props.onRemove(selected.id);
        }}
        onValidityChange={props.onValidityChange}
        {...(phone ? { onDone: props.onCloseSheet } : {})}
      />
    );

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headText}>
          <Eyebrow>Your list</Eyebrow>
          <h1 className="h1" tabIndex={-1}>
            Check your list
          </h1>
          <p className="lede">Bix understood these items. Fix anything that&apos;s wrong before we look for products.</p>
        </div>
        <div className={styles.headBix}>
          <BixSprite pose="friendly-wave" size={84} decorative />
        </div>
      </div>
      {props.usedFallback ? (
        <Notice variant="info" icon={<Icon icon={Info} />}>
          Using demo answers because AI is unavailable.
        </Notice>
      ) : null}
      {flagged.length > 0 ? (
        <Notice
          variant="info"
          icon={<Icon icon={Info} />}
          title={flagged.length === 1 ? `Please check "${flagged[0]?.name ?? ''}"` : 'Please check the marked items'}
        >
          {flagged.length === 1
            ? 'Bix made a best guess. Add details if you know them.'
            : `Bix made a best guess for ${flagged.map((item) => `"${item.name}"`).join(', ')}. Add details if you know them.`}
        </Notice>
      ) : null}
      {empty ? (
        <Card variant="paper">
          <div className={styles.empty}>
            <BixSprite pose="resting" size={110} />
            <h2 className="title">Your list is empty</h2>
            <p className="body-sm">Add at least one item to find products.</p>
            <Row>
              <Button variant="primary" leadingIcon={<Icon icon={Plus} />} onClick={props.onAdd}>
                Add an item
              </Button>
              <Button onClick={props.onBack}>Describe again</Button>
            </Row>
          </div>
        </Card>
      ) : (
        <div className={styles.split}>
          <div className={styles.pick} role="list" aria-label="Items">
            {items.map((item) => (
              <div role="listitem" key={item.id}>
                <ItemCard
                  item={item}
                  selected={item.id === selected?.id}
                  onSelect={() => {
                    props.onSelect(item.id);
                  }}
                />
              </div>
            ))}
            <div role="listitem">
              <Button leadingIcon={<Icon icon={Plus} />} blocked={full} onClick={props.onAdd}>
                Add another item
              </Button>
              {full ? (
                <p className="body-sm" role="status">
                  Your list can have up to {MAX_ITEMS} items.
                </p>
              ) : null}
            </div>
          </div>
          {!phone ? (
            <div className={styles.editorDesk}>
              <Card>{editor}</Card>
            </div>
          ) : null}
        </div>
      )}
      {phone ? (
        <Sheet open={props.sheetOpen && !empty} label="Edit item" onClose={props.onCloseSheet}>
          {editor}
        </Sheet>
      ) : null}
      <div className={styles.actionbar}>
        <span className={styles.status} role="status">
          {invalid ? (
            <b className={styles.statusError}>Fix the budget or name to continue</b>
          ) : empty ? (
            'Add an item to continue'
          ) : (
            `${String(items.length)} ${items.length === 1 ? 'item' : 'items'} · You can change these later`
          )}
        </span>
        <Row>
          <Button variant="ghost" leadingIcon={<Icon icon={ArrowLeft} />} onClick={props.onBack}>
            Back
          </Button>
          <Button variant="primary" trailingIcon={<Icon icon={ArrowRight} />} blocked={blocked} onClick={props.onConfirm}>
            Confirm and continue
          </Button>
        </Row>
      </div>
    </>
  );
}
