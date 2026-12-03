import { describe, expect, it } from 'vitest';
import products from '../../../data/mall/hollow-moon/products.json';
import stores from '../../../data/mall/hollow-moon/stores.json';
import { buildCatalogue, matchesForItem } from '../../domain/discovery';
import type { CatalogueProduct } from '../../domain/discovery';
import { createDemoItems } from '../../domain/shopping/demo';
import type { ShoppingItem } from '../../domain/shopping/types';
import { render } from '../../ui/render';
import { DiscoverView } from './DiscoverView';
import type { DiscoverViewProps } from './DiscoverView';

const noop = () => undefined;
const catalogue = buildCatalogue(products.products as unknown as CatalogueProduct[], stores.stores);
const items = createDemoItems();
const [shoes] = items as [ShoppingItem];
const shoeMatches = matchesForItem(shoes, catalogue, 'best');

function view(overrides: Partial<DiscoverViewProps> = {}) {
  return render(
    <DiscoverView
      status="ready"
      items={items}
      selectedItemId="item-1"
      sort="best"
      matches={shoeMatches}
      matchCounts={{ 'item-1': shoeMatches.length, 'item-2': 5, 'item-3': 5 }}
      visibleCount={12}
      compare={[]}
      compareOpen={false}
      chosen={{}}
      skipped={[]}
      sharedByStore={{}}
      stopCount={0}
      unroutedNames={[]}
      phone={false}
      announcement=""
      staleChoiceRemoved={false}
      onSelectItem={noop}
      onSort={noop}
      onToggleCompare={noop}
      onOpenCompare={noop}
      onCloseCompare={noop}
      onChoose={noop}
      onShowMore={noop}
      onSkip={noop}
      onEditList={noop}
      onBack={noop}
      onContinue={noop}
      onRetry={noop}
      {...overrides}
    />,
  );
}

function tagOf(html: string, text: string): string {
  const index = html.indexOf(text);
  const start = html.lastIndexOf('<button', index);
  return html.slice(start, html.indexOf('>', start) + 1);
}

describe('DiscoverView', () => {
  it('return mode (Switch store): Back to route replaces Back and Continue', () => {
    const html = view({ returnMode: true, items: [shoes], chosen: { 'item-1': [shoeMatches[0]?.product.id ?? ''] } });
    expect(html).toContain('Back to route');
    expect(html).not.toContain('to start point');
    expect(html).not.toContain('aria-label="Back"');
    expect(html).toContain('Your start point is kept');
  });

  it('normal: shows tabs, sort, the first tiles with badges, demo price and the honesty line', () => {
    const html = view();
    expect(html).toContain('Matches for your list');
    for (const name of ['Running shoes', 'Formal shirt', 'Birthday gift']) expect(html).toContain(name);
    expect(html).toContain('role="tabpanel"');
    expect(html).toContain('Best match');
    expect(html).toContain('Exact match');
    expect(html).toContain('Demo price');
    expect(html).toContain('All prices are demonstration prices. Availability is not live.');
    expect(html).toContain('Looking for:');
    expect(html).toContain('Nike or Adidas');
    expect(html).toContain('up to ₹4,000');
    expect(html.match(/<article/g)?.length).toBe(12);
  });

  it('shows the Show more button when there are more products than shown', () => {
    expect(view()).toContain('Show more (');
    expect(view({ visibleCount: 1000 })).not.toContain('Show more');
  });

  it('every tile has a compare toggle and a Choose button with a descriptive name', () => {
    const html = view();
    expect(html).toContain('aria-label="Compare ');
    expect(html).toContain('aria-label="Choose ');
    expect(html).toContain('for Running shoes"');
  });

  it('chosen: the tile says Chosen with a check and the bar counts it', () => {
    const first = shoeMatches[0];
    const html = view({ chosen: { 'item-1': [first?.product.id ?? ''] }, stopCount: 1 });
    expect(html).toContain('Chosen');
    expect(html).toContain('Press to remove the choice');
    expect(html).toContain('1 of 3 chosen · 1 store');
    expect(html).toContain('All your items have a chosen store');
  });

  it('lists the items that will not be routed when some are chosen', () => {
    const html = view({ chosen: { 'item-1': ['x'] }, stopCount: 1, unroutedNames: ['Formal shirt', 'Birthday gift'] });
    expect(html).toContain('These items will not be routed: Formal shirt, Birthday gift');
  });

  it('blocks Continue with the reason until a product is chosen', () => {
    const html = view();
    expect(html).toContain('Choose at least one store to continue');
    expect(tagOf(html, 'Continue')).toContain('aria-disabled="true"');
    const chosen = view({ chosen: { 'item-1': ['x'] }, stopCount: 1 });
    expect(tagOf(chosen, 'Continue')).not.toContain('aria-disabled');
  });

  it('blocks Compare until two products are picked, then enables it', () => {
    expect(tagOf(view(), 'Compare</span>')).toContain('aria-disabled="true"');
    const picked = view({ compare: ['a', 'b'] });
    expect(tagOf(picked, 'Compare</span>')).not.toContain('aria-disabled');
    expect(picked).toContain('2 to compare');
  });

  it('shows the same-store note on a tile whose store has another chosen item', () => {
    const storeId = shoeMatches[0]?.product.storeId ?? '';
    const html = view({ sharedByStore: { [storeId]: ['Formal shirt'] } });
    expect(html).toContain('Same store as Formal shirt');
  });

  it('comparison: side-by-side table with a Differs hint and Choose buttons', () => {
    const a = shoeMatches[0];
    const b = shoeMatches.find((m) => m.product.brand !== a?.product.brand);
    const html = view({ compare: [a?.product.id ?? '', b?.product.id ?? ''], compareOpen: true });
    expect(html).toContain('Comparing 2 for Running shoes');
    expect(html).toContain('<table');
    expect(html).toContain('Differs');
    expect(html.match(/aria-label="Choose /g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('on phones the comparison opens in a sheet and not inline', () => {
    const a = shoeMatches[0];
    const b = shoeMatches[1];
    const html = view({ phone: true, compare: [a?.product.id ?? '', b?.product.id ?? ''], compareOpen: true });
    expect(html).toContain('aria-label="Comparison"');
    expect(html.match(/Comparing 2 for/g)).toHaveLength(1);
  });

  it('approximate only: warns that no exact match exists', () => {
    const approximate = shoeMatches.filter((m) => m.badge !== 'exact');
    const html = view({ matches: approximate });
    expect(html).toContain('No exact match for &quot;Running shoes&quot;');
    expect(html).toContain('Each card says what differs.');
  });

  it('no match: shows Bix confused, the plain message and the two actions', () => {
    const html = view({ matches: [], matchCounts: { 'item-1': 0, 'item-2': 5, 'item-3': 5 } });
    expect(html).toContain('No matching demonstration catalogue entry was found');
    expect(html).toContain('Edit my list');
    expect(html).toContain('Skip this item');
    expect(html).toContain('no match');
    expect(html).toContain('alt="');
  });

  it('skipped: the item says so and the skip action is blocked', () => {
    const html = view({ matches: [], skipped: ['item-1'] });
    expect(html).toContain('This item is skipped and will not be routed.');
    expect(tagOf(html, 'Skipped')).toContain('aria-disabled="true"');
  });

  it('names a manual or unsupported item by its own name in the Looking for line', () => {
    const manual = { ...shoes, category: 'unknown', brands: [], budgetRupees: undefined };
    const html = view({ items: [manual], matches: [] });
    expect(html).toContain('Running shoes');
    expect(html).not.toContain('Unknown');
  });

  it('loading: shows the loader and no tiles', () => {
    const html = view({ status: 'loading', matches: [] });
    expect(html).toContain('Bix is checking the demo catalogue');
    expect(html).not.toContain('<article');
    expect(tagOf(html, 'Continue')).toContain('aria-disabled="true"');
  });

  it('error: explains, offers Try again and Back to my list', () => {
    const html = view({ status: 'error', matches: [] });
    expect(html).toContain('The demo catalogue did not load');
    expect(html).toContain('Try again');
    expect(html).toContain('Back to my list');
    expect(html).toContain('role="alert"');
  });

  it('empty list: offers to edit the list', () => {
    const html = view({ items: [], selectedItemId: undefined, matches: [], matchCounts: {} });
    expect(html).toContain('Your list is empty');
    expect(html).toContain('Edit my list');
  });

  it('shows the notice when a saved choice was removed and a live region for announcements', () => {
    const html = view({ staleChoiceRemoved: true, announcement: 'Choice removed' });
    expect(html).toContain('A saved choice is no longer in the catalogue');
    expect(html).toContain('Choice removed');
    expect(html).toContain('aria-live="polite"');
  });

  it('marks the chosen item in the tabs with a name that says so', () => {
    const html = view({ chosen: { 'item-2': ['x'] } });
    expect(html).toContain('aria-label="Formal shirt, chosen"');
  });
});
