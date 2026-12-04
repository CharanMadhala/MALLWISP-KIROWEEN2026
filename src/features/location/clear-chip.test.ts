import { describe, expect, it } from 'vitest';
import { initialState, reduce } from './location-state';

describe('example chip pressed again (S12)', () => {
  it('clears the text and any result', () => {
    const typed = reduce(initialState('LGF'), { type: 'edit', text: 'Outside Nike on the first floor' });
    const cleared = reduce({ ...typed, phase: 'confirm' }, { type: 'clear' });
    expect(cleared).toMatchObject({ text: '', phase: 'idle', chosen: undefined, candidates: [], manual: 'none' });
  });
});
