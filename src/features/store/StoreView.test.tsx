import { describe, expect, it } from 'vitest';

import { render } from '../../ui/render';
import { StoreView } from './StoreView';
import type { StoreViewProps } from './StoreView';

const noop = () => undefined;
const rows = [
  { itemId: 'item-1', name: 'Running shoes', detail: 'Nike Revolution 7 · ₹3,695 demo price', bought: false },
  { itemId: 'item-2', name: 'Birthday card', detail: 'Greeting card · ₹199 demo price', bought: true },
];

function view(extra: Partial<StoreViewProps> = {}) {
  return render(
    <StoreView
      status="ready"
      storeName="Nike"
      where="First Floor · stop 1 of 3"
      storeId="ST-FF-001"
      group={undefined}
      items={rows}
      done={false}
      last={false}
      canChooseOther
      message={undefined}
      onToggleItem={noop}
      onDone={noop}
      onNext={noop}
      onChooseOther={noop}
      onAddStop={noop}
      onPause={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('StoreView', () => {
  it('says the shopper has arrived and lists each item with its demo price', () => {
    const html = view();
    expect(html).toContain('You&#x27;ve arrived');
    expect(html).toContain('<h1');
    expect(html).toContain('First Floor · stop 1 of 3');
    expect(html).toContain('Running shoes');
    expect(html).toContain('₹3,695 demo price');
  });

  it('shows the reminder that arriving does not tick anything, and ticks only what is bought', () => {
    const html = view();
    expect(html).toContain("doesn&#x27;t mark anything as bought");
    expect(html.match(/checked=""/g)).toHaveLength(1);
  });

  it('offers Next destination, or Finish journey when no stop is left', () => {
    expect(view()).toContain('Next destination');
    const last = view({ last: true, canChooseOther: false });
    expect(last).toContain('Finish journey');
    expect(last).not.toContain('Choose another store');
  });

  it('uses the friendly wave before anything is ticked and the celebrating pose after', () => {
    expect(view({ items: rows.map((r) => ({ ...r, bought: false })) })).toContain('bix-friendly-wave');
    expect(view()).toContain('bix-celebrating');
  });

  it('shows the store complete notice instead of the button, independent of purchases', () => {
    const open = view({ items: rows.map((r) => ({ ...r, bought: false })) });
    expect(open).toContain('Store visit complete');
    expect(open).not.toContain('data-testid="store-complete"');
    const done = view({ done: true, items: rows.map((r) => ({ ...r, bought: false })) });
    expect(done).toContain('data-testid="store-complete"');
    expect(done.match(/checked=""/g)).toBeNull();
  });

  it('explains an extra stop with nothing on the list', () => {
    expect(view({ items: [] })).toContain('added as an extra stop');
  });

  it('shows loading and error states with a retry', () => {
    expect(view({ status: 'loading' })).toContain('Loading your store list');
    const error = view({ status: 'error' });
    expect(error).toContain('The store list did not load');
    expect(error).toContain('Try again');
  });

  it('shows a warning message from a failed change', () => {
    expect(view({ message: 'That stop is not on your route.' })).toContain('That stop is not on your route.');
  });
});
