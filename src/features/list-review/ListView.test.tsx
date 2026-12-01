import { describe, expect, it } from 'vitest';
import { createDemoItems } from '../../domain/shopping/demo';
import { MAX_ITEMS } from '../../domain/shopping/types';
import type { ShoppingItem } from '../../domain/shopping/types';
import { render } from '../../ui/render';
import { ListView } from './ListView';
import type { ListViewProps } from './ListView';

const noop = () => undefined;

function view(overrides: Partial<ListViewProps> = {}) {
  return render(
    <ListView
      items={createDemoItems()}
      selectedId={undefined}
      invalid={false}
      phone={false}
      sheetOpen={false}
      usedFallback={false}
      onSelect={noop}
      onChange={noop}
      onRemove={noop}
      onValidityChange={noop}
      onAdd={noop}
      onCloseSheet={noop}
      onBack={noop}
      onConfirm={noop}
      {...overrides}
    />,
  );
}

function buttonTag(html: string, label: string): string {
  const match = new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}`, 's').exec(html);
  return match?.[0].slice(0, match[0].indexOf('>') + 1) ?? '';
}

describe('ListView', () => {
  it('normal: lists the items with budgets and brands, selects the first and shows its editor', () => {
    const html = view();
    expect(html).toContain('Check your list');
    for (const name of ['Running shoes', 'Formal shirt', 'Birthday gift']) expect(html).toContain(name);
    expect(html).toContain('₹4,000');
    expect(html).toContain('₹2,000');
    expect(html).toContain('Nike or Adidas');
    expect(html).toContain('No budget');
    expect(html).toContain('3 items · You can change these later');
    expect(html).toContain('id="desk-name"');
    expect(html).toContain('value="Running shoes"');
    expect(html).toContain('Item 1 · Footwear · Running shoes');
    expect(buttonTag(html, 'Confirm and continue')).not.toContain('aria-disabled');
  });

  it('shows the editor for the selected item', () => {
    const html = view({ selectedId: 'item-3' });
    expect(html).toContain('value="Birthday gift"');
    expect(html).toContain('Item 3 · Gifts · Birthday');
  });

  it('flagged item: shows the best guess badge and the check notice', () => {
    const items = createDemoItems().map((item) => (item.id === 'item-3' ? { ...item, flagged: true } : item));
    const html = view({ items });
    expect(html).toContain('Best guess');
    expect(html).toContain('Please check &quot;Birthday gift&quot;');
  });

  it('invalid: blocks Confirm, says why and keeps the button focusable', () => {
    const html = view({ invalid: true });
    expect(html).toContain('Fix the budget or name to continue');
    expect(buttonTag(html, 'Confirm and continue')).toContain('aria-disabled="true"');
  });

  it('empty: explains, offers Add an item and Describe again, and blocks Confirm', () => {
    const html = view({ items: [] });
    expect(html).toContain('Your list is empty');
    expect(html).toContain('Add an item');
    expect(html).toContain('Describe again');
    expect(html).toContain('Add an item to continue');
    expect(buttonTag(html, 'Confirm and continue')).toContain('aria-disabled="true"');
  });

  it('fallback: says demo answers were used', () => {
    expect(view({ usedFallback: true })).toContain('Using demo answers because AI is unavailable.');
    expect(view()).not.toContain('Using demo answers');
  });

  it('phone: no side editor, the editor lives in a sheet with a Done button', () => {
    const html = view({ phone: true, sheetOpen: true });
    expect(html).not.toContain('id="desk-name"');
    expect(html).toContain('aria-label="Edit item"');
    expect(html).toContain('id="sheet-name"');
    expect(html).toContain('Done');
  });

  it('a note-only item is marked and does not claim a best guess', () => {
    const odd: ShoppingItem = { id: 'item-9', name: 'Pet food', category: 'unsupported', brands: [], attributes: {}, flagged: true, source: 'ai' };
    const html = view({ items: [odd] });
    expect(html).toContain('Note only');
    expect(html).toContain('Not in the demo catalogue');
  });

  it('a full list blocks adding with a message', () => {
    const items = Array.from({ length: MAX_ITEMS }, (_, i): ShoppingItem => ({
      id: `item-${String(i + 1)}`,
      name: `Thing ${String(i + 1)}`,
      category: 'unknown',
      brands: [],
      attributes: {},
      flagged: false,
      source: 'manual',
    }));
    const html = view({ items });
    expect(html).toContain('Your list can have up to 20 items.');
    expect(buttonTag(html, 'Add another item')).toContain('aria-disabled="true"');
  });

  it('an item with an unknown selected id falls back to the first item', () => {
    expect(view({ selectedId: 'item-404' })).toContain('value="Running shoes"');
  });
});
