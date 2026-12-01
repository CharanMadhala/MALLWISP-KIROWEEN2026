import { describe, expect, it } from 'vitest';
import type { Candidate, Resolution } from '../../domain/location';
import { initialState, reduce } from './location-state';

const a: Candidate = { kind: 'landmark', id: 'LM-FF-LIFT-01', name: 'West lift', floor: 'FF', description: 'd', nodeId: 'FF-N037', x: 1, y: 2 };
const b: Candidate = { ...a, id: 'LM-FF-LIFT-02', name: 'East lift', nodeId: 'FF-N038' };
const res = (confidence: Resolution['confidence'], candidates: Candidate[]): Resolution => ({ confidence, candidates, needsAi: false });

describe('location state', () => {
  it('goes to confirm for one exact match and moves the map to its floor', () => {
    const s = reduce(initialState('LGF', 'x'), { type: 'resolved', resolution: res('exact', [a]) });
    expect(s).toMatchObject({ phase: 'confirm', chosen: a, floor: 'FF', confidence: 'exact' });
  });

  it('shows radio candidates for several matches and needs a selection before confirming', () => {
    let s = reduce(initialState('LGF'), { type: 'resolved', resolution: res('ambiguous', [a, b]) });
    expect(s.phase).toBe('candidates');
    expect(reduce(s, { type: 'use-selected' }).phase).toBe('candidates');
    s = reduce(s, { type: 'select', id: b.id });
    s = reduce(s, { type: 'use-selected' });
    expect(s).toMatchObject({ phase: 'confirm', chosen: b });
  });

  it('ignores a selection that is not a candidate', () => {
    const s = reduce(initialState('LGF'), { type: 'resolved', resolution: res('ambiguous', [a, b]) });
    expect(reduce(s, { type: 'select', id: 'LM-ZZ-1' }).selectedId).toBeUndefined();
  });

  it('asks for detail and opens the list when nothing matches', () => {
    const s = reduce(initialState('LGF'), { type: 'resolved', resolution: { confidence: 'none', candidates: [], question: 'More?', needsAi: false } });
    expect(s).toMatchObject({ phase: 'needs-detail', manual: 'list', question: 'More?' });
  });

  it('keeps the typed text when the AI fails and offers the list', () => {
    let s = reduce(initialState('LGF'), { type: 'edit', text: 'near the thing' });
    s = reduce(s, { type: 'resolving' });
    s = reduce(s, { type: 'ai-failed', message: 'down' });
    expect(s).toMatchObject({ phase: 'ai-unavailable', text: 'near the thing', manual: 'list', message: 'down' });
  });

  it('Not right returns to the start and keeps the text', () => {
    let s = reduce(initialState('LGF', 'hello'), { type: 'resolved', resolution: res('exact', [a]) });
    s = reduce(s, { type: 'reject' });
    expect(s).toMatchObject({ phase: 'idle', text: 'hello', chosen: undefined });
  });

  it('a manual pick goes straight to confirm', () => {
    expect(reduce(initialState('LGF'), { type: 'pick', candidate: a })).toMatchObject({ phase: 'confirm', chosen: a, floor: 'FF' });
  });
});
