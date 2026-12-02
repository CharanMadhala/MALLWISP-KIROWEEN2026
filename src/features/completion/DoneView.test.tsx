import { describe, expect, it } from 'vitest';

import { render } from '../../ui/render';
import { DoneView } from './DoneView';
import type { DoneViewProps } from './DoneView';

const noop = () => undefined;
const bought = [
  { itemId: 'item-1', label: 'Running shoes · Nike', floor: 'FF', sticker: { storeId: 'ST-FF-001', name: 'Nike', group: 'footwear-sports' } },
  { itemId: 'item-2', label: 'Formal shirt · Van Heusen', floor: 'FF' },
];
const left = [{ itemId: 'item-3', label: 'Birthday gift · Gift Gallery', floor: 'SF' }];

function view(extra: Partial<DoneViewProps> = {}) {
  return render(
    <DoneView
      status="ready"
      bought={bought}
      remaining={[]}
      stats={{ storesVisited: 3, storesTotal: 3, bought: 2, distanceM: 420, minutes: 8 }}
      exit="available"
      message={undefined}
      onExit={noop}
      onNewList={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('DoneView', () => {
  it('shows the small store sticker beside a row that has a store, and none beside a row without', () => {
    const html = view();
    expect(html).toContain('data-sticker="badge"');
    expect(html.match(/data-sticker=/g)?.length).toBe(1);
  });


  it('celebrates when nothing is left, with Bix celebrating in the night hero', () => {
    const html = view();
    expect(html).toContain('done!');
    expect(html).toContain('bix-celebrating');
    expect(html).toContain('data-night');
    expect(html).toContain('Nothing left. Everything is done.');
  });

  it('says "Nearly there" and lists what is still on the list', () => {
    const html = view({ remaining: left });
    expect(html).toContain('Nearly');
    expect(html).toContain('1 item is still on your list');
    expect(html).toContain('Birthday gift · Gift Gallery');
  });

  it('lists the bought items with their floors', () => {
    const html = view();
    expect(html).toContain('Running shoes · Nike');
    expect(html).toContain('>FF<');
  });

  it('shows the four summary tiles from the recorded totals', () => {
    const html = view();
    expect(html).toContain('of 3 visited');
    expect(html).toContain('420 m');
    expect(html).toContain('8 min');
    expect(html).toContain('estimated');
    expect(html.match(/tileLabel/g)).toHaveLength(4);
  });

  it('offers the exit route, resumes it, or says an exit was reached', () => {
    expect(view()).toContain('Guide me to an exit');
    expect(view({ exit: 'continue' })).toContain('Continue to the exit');
    const reached = view({ exit: 'reached' });
    expect(reached).not.toContain('Guide me to an exit');
    expect(reached).toContain('data-testid="exit-reached"');
    expect(view()).toContain('Start a new list');
  });

  it('shows loading, error and a failed-exit message', () => {
    expect(view({ status: 'loading' })).toContain('Loading your summary');
    expect(view({ status: 'error' })).toContain('The summary did not load');
    expect(view({ message: 'No entrance can be reached from here in the demo data.' })).toContain('No entrance can be reached');
  });

  it('does not claim tracking or live data', () => {
    expect(view()).toContain('not from tracking');
  });
});
