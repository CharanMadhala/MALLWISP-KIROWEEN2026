import { useState } from 'react';
import { parseBrands, parseBudget } from '../../domain/shopping/normalise';
import { MAX_NAME_LENGTH } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { Button } from '../../ui/Button/Button';
import { Field } from '../../ui/Field/Field';
import { Input } from '../../ui/Field/Input';
import { Icon } from '../../ui/Icon/Icon';
import { Trash2 } from '../../ui/icons';
import { Eyebrow } from '../../ui/layout/Eyebrow';
import { Row } from '../../ui/layout/Row';
import { Stack } from '../../ui/layout/Stack';
import { brandsLabel, categoryLabel } from './format';
import styles from './ListScreen.module.css';

export type ItemPatch = Partial<Omit<ShoppingItem, 'id'>>;

interface ItemEditorProps {
  item: ShoppingItem;
  position: number;
  /** Applies a valid change to the session list. Invalid text is never applied. */
  onChange: (patch: ItemPatch) => void;
  onRemove: () => void;
  /** Tells the screen whether this editor currently holds text that cannot be saved. */
  onValidityChange: (valid: boolean) => void;
  /** Phones: a Done button closes the sheet. */
  onDone?: () => void;
  /** Unique prefix for field ids, because the desktop editor and the phone sheet never exist together but ids must stay unique. */
  idPrefix: string;
}

const NAME_ERROR = 'Enter an item name';
const BUDGET_ERROR = 'Enter a number, like 4,000';

/**
 * Edits one item. Each field keeps its own text, applies it to the session when it is valid
 * and shows an error when it is not, so half-typed text such as "4," is never lost or rejected mid-edit.
 * The parent keys this component by item id, so the text resets when another item is picked.
 */
export function ItemEditor({ item, position, onChange, onRemove, onValidityChange, onDone, idPrefix }: ItemEditorProps) {
  const [name, setName] = useState(item.name);
  const [budget, setBudget] = useState(item.budgetRupees === undefined ? '' : String(item.budgetRupees));
  const [brands, setBrands] = useState(brandsLabel(item.brands).replace(/ or /g, ', '));
  const [use, setUse] = useState(item.useCase ?? '');
  const [notes, setNotes] = useState(item.notes ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [budgetError, setBudgetError] = useState<string | undefined>(undefined);

  function report(nextName: string | undefined, nextBudget: string | undefined) {
    const nameBad = (nextName ?? name).trim() === '';
    const budgetBad = !parseBudget(nextBudget ?? budget).ok;
    onValidityChange(!nameBad && !budgetBad);
  }

  function changeName(text: string) {
    setName(text);
    const trimmed = text.trim();
    if (trimmed === '') {
      setNameError(NAME_ERROR);
    } else {
      setNameError(undefined);
      onChange({ name: trimmed });
    }
    report(text, undefined);
  }

  function changeBudget(text: string) {
    setBudget(text);
    const parsed = parseBudget(text);
    if (parsed.ok) {
      setBudgetError(undefined);
      // An undefined budget clears it. JSON drops the key when the session is saved.
      onChange({ budgetRupees: parsed.value });
    } else {
      setBudgetError(BUDGET_ERROR);
    }
    report(undefined, text);
  }

  return (
    <Stack>
      <Row between>
        <Stack size="sm">
          <Eyebrow>{`Item ${String(position)} · ${categoryLabel(item.category)}`}</Eyebrow>
          <h2 className="h2" tabIndex={-1}>
            {item.name}
          </h2>
        </Stack>
        <Button size="sm" variant="ghost" leadingIcon={<Icon icon={Trash2} />} onClick={onRemove}>
          Remove
        </Button>
      </Row>
      <Field label="Item name" htmlFor={`${idPrefix}-name`} {...(nameError !== undefined ? { error: nameError } : {})}>
        <Input
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          onChange={(event) => {
            changeName(event.target.value);
          }}
        />
      </Field>
      <div className={styles.twoUp}>
        <Field label="Budget (₹)" htmlFor={`${idPrefix}-budget`} {...(budgetError !== undefined ? { error: budgetError } : {})}>
          <Input
            value={budget}
            inputMode="numeric"
            placeholder="Optional"
            autoComplete="off"
            onChange={(event) => {
              changeBudget(event.target.value);
            }}
          />
        </Field>
        <Field label="Preferred brands" htmlFor={`${idPrefix}-brands`}>
          <Input
            value={brands}
            placeholder="Any brand"
            autoComplete="off"
            onChange={(event) => {
              setBrands(event.target.value);
              onChange({ brands: parseBrands(event.target.value) });
            }}
          />
        </Field>
      </div>
      <Field label="Use or occasion" htmlFor={`${idPrefix}-use`}>
        <Input
          value={use}
          maxLength={200}
          autoComplete="off"
          onChange={(event) => {
            setUse(event.target.value);
            const trimmed = event.target.value.trim();
            onChange({ useCase: trimmed === '' ? undefined : trimmed });
          }}
        />
      </Field>
      <Field label="Other details" htmlFor={`${idPrefix}-notes`}>
        <Input
          value={notes}
          maxLength={500}
          placeholder="Size, colour, material…"
          autoComplete="off"
          onChange={(event) => {
            setNotes(event.target.value);
            const trimmed = event.target.value.trim();
            onChange({ notes: trimmed === '' ? undefined : trimmed });
          }}
        />
      </Field>
      {onDone !== undefined ? (
        <Row>
          <Button variant="primary" blocked={nameError !== undefined || budgetError !== undefined} onClick={onDone}>
            Done
          </Button>
        </Row>
      ) : null}
    </Stack>
  );
}
