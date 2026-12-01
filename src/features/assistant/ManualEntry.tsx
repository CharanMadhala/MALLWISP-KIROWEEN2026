import { useState } from 'react';
import { MAX_NAME_LENGTH } from '../../domain/shopping/types';
import { Button } from '../../ui/Button/Button';
import { Field } from '../../ui/Field/Field';
import { Input } from '../../ui/Field/Input';
import { Icon } from '../../ui/Icon/Icon';
import { Plus } from '../../ui/icons';
import { Stack } from '../../ui/layout/Stack';
import styles from './AssistantScreen.module.css';

export type ManualAddResult = { ok: true } | { ok: false; nameError?: string; budgetError?: string; formError?: string };

interface ManualEntryProps {
  /** Names already on the list, shown so the shopper sees what was added. */
  listNames: readonly string[];
  /** Validates and adds one item. */
  onAdd: (name: string, budgetText: string) => ManualAddResult;
  onContinue: () => void;
}

/** Add items one by one instead of describing them. Items go straight onto the list in the session. */
export function ManualEntry({ listNames, onAdd, onContinue }: ManualEntryProps) {
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [errors, setErrors] = useState<{ name?: string; budget?: string; form?: string }>({});

  function add() {
    const result = onAdd(name, budget);
    if (result.ok) {
      setName('');
      setBudget('');
      setErrors({});
      return;
    }
    setErrors({
      ...(result.nameError !== undefined ? { name: result.nameError } : {}),
      ...(result.budgetError !== undefined ? { budget: result.budgetError } : {}),
      ...(result.formError !== undefined ? { form: result.formError } : {}),
    });
  }

  return (
    <Stack size="sm">
      <div className={styles.manualRow}>
        <div className={styles.manualName}>
          <Field label="Item" htmlFor="manual-name" {...(errors.name !== undefined ? { error: errors.name } : {})}>
            <Input
              value={name}
              maxLength={MAX_NAME_LENGTH}
              placeholder="e.g. Running shoes"
              autoComplete="off"
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
          </Field>
        </div>
        <div className={styles.manualBudget}>
          <Field label="Budget (₹)" htmlFor="manual-budget" {...(errors.budget !== undefined ? { error: errors.budget } : {})}>
            <Input
              value={budget}
              inputMode="numeric"
              placeholder="4,000"
              autoComplete="off"
              onChange={(event) => {
                setBudget(event.target.value);
              }}
            />
          </Field>
        </div>
        <Button leadingIcon={<Icon icon={Plus} />} onClick={add}>
          Add
        </Button>
      </div>
      {errors.form !== undefined ? (
        <p className="body-sm" role="alert">
          {errors.form}
        </p>
      ) : null}
      {listNames.length > 0 ? (
        <div>
          <p className="body-sm">On your list so far:</p>
          <ul className={styles.names}>
            {listNames.map((listName, index) => (
              // Names can repeat, so the position is part of the key.
              <li key={`${String(index)}-${listName}`}>{listName}</li>
            ))}
          </ul>
          <Button variant="primary" onClick={onContinue}>
            Continue to my list
          </Button>
        </div>
      ) : null}
    </Stack>
  );
}
