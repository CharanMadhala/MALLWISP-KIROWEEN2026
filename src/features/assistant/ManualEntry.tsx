import { useState } from 'react';
import { Button } from '../../ui/Button/Button';
import { Icon } from '../../ui/Icon/Icon';
import { ArrowRight, Plus } from '../../ui/icons';
import { Stack } from '../../ui/layout/Stack';
import { AddItemSheet } from '../add-item/AddItemSheet';
import type { WizardResult } from '../add-item/wizard-model';
import styles from './AssistantScreen.module.css';

interface ManualEntryProps {
  /** Names already on the list, shown so the shopper sees what was added. */
  listNames: readonly string[];
  /** Adds one item. Returns an error message when it could not be added. */
  onAdd: (result: WizardResult) => string | undefined;
  onContinue: () => void;
}

/**
 * Add items one by one instead of describing them (S12): each item is picked in the step-by-step pop-up
 * (what, which kind, brands, price) from what the demo mall sells. The pop-up opens as soon as this mode is turned on.
 */
export function ManualEntry({ listNames, onAdd, onContinue }: ManualEntryProps) {
  // Turning this mode on opens the pop-up straight away.
  const [open, setOpen] = useState(true);

  return (
    <Stack size="sm">
      {listNames.length > 0 ? (
        <p className="body-sm" aria-live="polite">
          On your list: {listNames.join(', ')}
        </p>
      ) : (
        <p className="body-sm">Pick each item step by step: what it is, the brands you like and your budget.</p>
      )}
      <div className={styles.manualActions}>
        <Button
          leadingIcon={<Icon icon={Plus} />}
          onClick={() => {
            setOpen(true);
          }}
        >
          {listNames.length > 0 ? 'Add another item' : 'Add an item'}
        </Button>
        {listNames.length > 0 ? (
          <Button variant="primary" trailingIcon={<Icon icon={ArrowRight} />} onClick={onContinue}>
            Continue to my list
          </Button>
        ) : null}
      </div>
      <AddItemSheet
        open={open}
        onAdd={onAdd}
        onClose={() => {
          setOpen(false);
        }}
      />
    </Stack>
  );
}
