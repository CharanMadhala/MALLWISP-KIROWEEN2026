import { describe, expect, it } from 'vitest';
import {
  closeCompare,
  initialState,
  MAX_COMPARE,
  openCompare,
  PAGE_SIZE,
  selectItem,
  setSort,
  showMore,
  skipItem,
  toggleCompare,
  visibleCount,
} from './discovery-state';

describe('discovery screen state', () => {
  it('starts on the first item with the best-match sort', () => {
    const state = initialState('item-1');
    expect(state).toMatchObject({ selectedItemId: 'item-1', sort: 'best', compare: [], compareOpen: false });
  });

  it('keeps the same state when selecting the selected item', () => {
    const state = initialState('item-1');
    expect(selectItem(state, 'item-1')).toBe(state);
  });

  it('clears the comparison when another item is selected', () => {
    let state = initialState('item-1');
    state = toggleCompare(state, 'PR-SHOE-0001').state;
    state = toggleCompare(state, 'PR-SHOE-0002').state;
    state = openCompare(state);
    const next = selectItem(state, 'item-2');
    expect(next.selectedItemId).toBe('item-2');
    expect(next.compare).toEqual([]);
    expect(next.compareOpen).toBe(false);
  });

  it('adds and removes products from the comparison', () => {
    let state = initialState('item-1');
    state = toggleCompare(state, 'PR-SHOE-0001').state;
    state = toggleCompare(state, 'PR-SHOE-0002').state;
    expect(state.compare).toEqual(['PR-SHOE-0001', 'PR-SHOE-0002']);
    state = toggleCompare(state, 'PR-SHOE-0001').state;
    expect(state.compare).toEqual(['PR-SHOE-0002']);
  });

  it('refuses a fifth product', () => {
    let state = initialState('item-1');
    for (let n = 1; n <= MAX_COMPARE; n += 1) state = toggleCompare(state, `PR-SHOE-000${String(n)}`).state;
    const result = toggleCompare(state, 'PR-SHOE-0009');
    expect(result.refused).toBe(true);
    expect(result.state).toBe(state);
    expect(result.state.compare).toHaveLength(MAX_COMPARE);
  });

  it('opens the comparison only with two or more products and closes it when fewer remain', () => {
    let state = initialState('item-1');
    state = toggleCompare(state, 'PR-SHOE-0001').state;
    expect(openCompare(state).compareOpen).toBe(false);
    state = toggleCompare(state, 'PR-SHOE-0002').state;
    state = openCompare(state);
    expect(state.compareOpen).toBe(true);
    state = toggleCompare(state, 'PR-SHOE-0002').state;
    expect(state.compareOpen).toBe(false);
    expect(closeCompare(state)).toBe(state);
  });

  it('changes the sort and pages the results per item', () => {
    const state = setSort(initialState('item-1'), 'price');
    expect(state.sort).toBe('price');
    expect(setSort(state, 'price')).toBe(state);
    expect(visibleCount(state, 'item-1')).toBe(PAGE_SIZE);
    const more = showMore(state, 'item-1');
    expect(visibleCount(more, 'item-1')).toBe(PAGE_SIZE * 2);
    expect(visibleCount(more, 'item-2')).toBe(PAGE_SIZE);
  });

  it('records a skipped item once', () => {
    const state = skipItem(initialState('item-1'), 'item-2');
    expect(state.skipped).toEqual(['item-2']);
    expect(skipItem(state, 'item-2')).toBe(state);
  });
});
