import { describe, expect, it } from 'vitest';

import { emptySession, parseSession } from './session-schema';

const valid = {
  schemaVersion: 1,
  completedSteps: ['welcome', 'assistant'],
  selectedStoreId: 'store_1',
  paused: false,
};

describe('Session_Schema', () => {
  it('accepts a valid session and an empty one', () => {
    expect(parseSession(valid)).toEqual(valid);
    expect(parseSession(emptySession())).toEqual(emptySession());
  });

  it('accepts a null store id', () => {
    expect(parseSession({ ...valid, selectedStoreId: null })).toBeDefined();
  });

  it.each([
    ['another version', { ...valid, schemaVersion: 2 }],
    ['a missing version', { completedSteps: [], selectedStoreId: null, paused: false }],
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
