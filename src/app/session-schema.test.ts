import { describe, expect, it } from 'vitest';

import { emptySession, parseSession } from './session-schema';

const valid = {
  schemaVersion: 5,
  completedSteps: ['welcome', 'assistant'],
  selectedStoreId: 'store_1',
  paused: false,
  shoppingList: [],
  assistantDraft: '',
  chosenProducts: {},
  start: { nodeId: 'LGF-N075', label: 'Pillar B12', floor: 'LGF' },
  preference: 'lift',
  manualOrder: ['ST-FF-001'],
  removedStoreIds: [],
  navigation: null,
};

const goodNav = {
  anchorNodeId: 'LGF-N075',
  order: ['ST-FF-001', 'LM-FF-WC-01'],
  confirmedCheckpoints: 2,
  instructionsDone: 3,
  reachedStopIds: [],
  skippedStopIds: [],
  facilityStopIds: ['LM-FF-WC-01'],
  arrivedStopId: null,
};

describe('Session_Schema', () => {
  it('accepts valid navigation progress', () => {
    expect(parseSession({ ...valid, navigation: goodNav })).toEqual({ ...valid, navigation: goodNav });
  });

  it('accepts a valid session and an empty one', () => {
    expect(parseSession(valid)).toEqual(valid);
    expect(parseSession(emptySession())).toEqual(emptySession());
  });

  it('accepts a null store id', () => {
    expect(parseSession({ ...valid, selectedStoreId: null })).toBeDefined();
  });

  it.each([
    ['version 1', { ...valid, schemaVersion: 1 }],
    ['version 2 (before chosen products)', { ...valid, schemaVersion: 2 }],
    ['version 3 (before the start and route inputs)', { ...valid, schemaVersion: 3 }],
    ['version 4 (before navigation progress)', { ...valid, schemaVersion: 4 }],
    ['navigation with an extra key', { ...valid, navigation: { ...goodNav, extra: 1 } }],
    ['navigation with a bad anchor', { ...valid, navigation: { ...goodNav, anchorNodeId: 'nope' } }],
    ['navigation with instructionsDone ahead of confirmed', { ...valid, navigation: { ...goodNav, instructionsDone: 4 } }],
    ['navigation with a negative count', { ...valid, navigation: { ...goodNav, confirmedCheckpoints: -1, instructionsDone: -1 } }],
    ['navigation with a duplicate stop', { ...valid, navigation: { ...goodNav, order: ['ST-FF-001', 'ST-FF-001'] } }],
    ['navigation with too many stops', { ...valid, navigation: { ...goodNav, order: Array.from({ length: 15 }, (_, i) => `ST-FF-0${String(i).padStart(2, '0')}`) } }],
    ['an unknown preference', { ...valid, preference: 'teleport' }],
    ['a start with an extra key', { ...valid, start: { nodeId: 'LGF-N075', label: 'x', floor: 'LGF', x: 1 } }],
    ['a bad start node id', { ...valid, start: { nodeId: 'nope', label: 'x', floor: 'LGF' } }],
    ['more than 8 manual stops', { ...valid, manualOrder: Array.from({ length: 9 }, (_, i) => `ST-FF-00${String(i)}`) }],
    ['a bad removed store id', { ...valid, removedStoreIds: ['a b'] }],
    ['a missing version', { completedSteps: [], selectedStoreId: null, paused: false, shoppingList: [], assistantDraft: '', chosenProducts: {}, start: null, preference: 'escalator', manualOrder: null, removedStoreIds: [], navigation: null }],
    ['an extra key', { ...valid, extra: 1 }],
    ['a wrong type for paused', { ...valid, paused: 'no' }],
    ['a wrong type for completedSteps', { ...valid, completedSteps: 'welcome' }],
    ['an unknown step', { ...valid, completedSteps: ['welcome', 'nope'] }],
    ['an out-of-order set', { ...valid, completedSteps: ['welcome', 'list'] }],
    ['a duplicate step', { ...valid, completedSteps: ['welcome', 'welcome'] }],
    ['a bad store id', { ...valid, selectedStoreId: 'a b' }],
    ['an empty store id', { ...valid, selectedStoreId: '' }],
    ['a too long store id', { ...valid, selectedStoreId: 'a'.repeat(65) }],
    ['null', null],
    ['a string', 'text'],
    ['an array', []],
  ])('rejects %s', (_name, value) => {
    expect(parseSession(value)).toBeUndefined();
  });
});

describe('Session_Schema shopping list', () => {
  const item = {
    id: 'item-1',
    name: 'Running shoes',
    category: 'footwear.running-shoes',
    brands: ['Nike'],
    budgetRupees: 4000,
    attributes: {},
    flagged: false,
    source: 'ai',
  };
  const withList = (shoppingList: unknown[]) => ({ ...valid, shoppingList });

  it('accepts a valid item', () => {
    expect(parseSession(withList([item]))).toBeDefined();
  });

  it.each([
    ['a duplicate id', [item, item]],
    ['an empty name', [{ ...item, name: ' ' }]],
    ['a long name', [{ ...item, name: 'x'.repeat(101) }]],
    ['a decimal budget', [{ ...item, budgetRupees: 10.5 }]],
    ['a zero budget', [{ ...item, budgetRupees: 0 }]],
    ['a huge budget', [{ ...item, budgetRupees: 10_000_001 }]],
    ['a bad id', [{ ...item, id: 'x' }]],
    ['a bad category', [{ ...item, category: 'Not A Category' }]],
    ['an unknown key', [{ ...item, extra: 1 }]],
    ['a bad source', [{ ...item, source: 'robot' }]],
    ['21 items', Array.from({ length: 21 }, (_, i) => ({ ...item, id: `item-${String(i + 1)}` }))],
  ])('rejects %s', (_name, list) => {
    expect(parseSession(withList(list))).toBeUndefined();
  });

  it.each([
    ['a bad item id', { x: 'PR-SHOE-0001' }],
    ['a bad product id', { 'item-1': 'shoe' }],
    ['a lower-case product id', { 'item-1': 'pr-shoe-0001' }],
    ['more than 20 entries', Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`item-${String(i + 1)}`, 'PR-SHOE-0001']))],
  ])('rejects chosen products with %s', (_name, chosenProducts) => {
    expect(parseSession({ ...valid, chosenProducts })).toBeUndefined();
  });
  it('accepts valid chosen products and rejects a missing field', () => {
    expect(parseSession({ ...valid, chosenProducts: { 'item-1': 'PR-SHOE-0001' } })).toBeDefined();
    const withoutChosen = Object.fromEntries(Object.entries(valid).filter(([key]) => key !== 'chosenProducts'));
    expect(parseSession(withoutChosen)).toBeUndefined();
  });
  it('rejects a draft over 1000 characters', () => {
    expect(parseSession({ ...valid, assistantDraft: 'x'.repeat(1001) })).toBeUndefined();
  });
});
