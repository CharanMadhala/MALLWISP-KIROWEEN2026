import { describe, expect, it } from 'vitest';
import { resolveLocation } from '../../domain/location';
import { resolveText } from './location-flow';
import { createFakeLocationService } from './location-service';
import { testIndex } from './test-index';
import { EXAMPLES } from './LocationView';

const never = createFakeLocationService({ ok: false, reason: 'unavailable' });
const noop = () => undefined;

// Find a typo'd store name that the real pipeline classifies as a single probable match.
const PROBABLE = 'Voltline Digitl';

describe('resolveText', () => {
  it.each(EXAMPLES)('S12: the example "%s" resolves with no AI call (the AI note says so)', async (example) => {
    const service = createFakeLocationService({ ok: false, reason: 'unavailable' });
    const action = await resolveText(example, testIndex, service, 'a1', noop);
    expect(service.calls).toHaveLength(0);
    expect(action.type).toBe('resolved');
  });

  it('resolves a pillar with no AI call (SC-PILLAR-01)', async () => {
    const service = createFakeLocationService({ ok: false, reason: 'unavailable' });
    const action = await resolveText("I'm in the basement near pillar B12", testIndex, service, 'a1', noop);
    expect(service.calls).toHaveLength(0);
    expect(action).toMatchObject({ type: 'resolved', resolution: { confidence: 'exact' } });
    if (action.type === 'resolved') expect(action.resolution.candidates[0]?.id).toBe('LM-LGF-P-B12');
  });

  it('shows the lifts as candidates without asking the AI (SC-AMBIG-01)', async () => {
    const service = createFakeLocationService({ ok: false, reason: 'unavailable' });
    const action = await resolveText('I am near the lift', testIndex, service, 'a1', noop);
    expect(service.calls).toHaveLength(0);
    expect(action.type).toBe('resolved');
    if (action.type === 'resolved') {
      expect(action.resolution.confidence).toBe('ambiguous');
      expect(action.resolution.candidates.length).toBeGreaterThan(1);
    }
  });

  it('asks the AI once with the shortlist for a probable match, and keeps a valid answer', async () => {
    const resolution = resolveLocation(PROBABLE, testIndex);
    expect(resolution.confidence).toBe('probable');
    const id = resolution.candidates[0]?.id ?? '';
    const service = createFakeLocationService({ ok: true, result: { candidates: [{ id, confidence: 'exact' }] } });
    let started = 0;
    const action = await resolveText(PROBABLE, testIndex, service, 'a1', () => (started += 1));
    expect(started).toBe(1);
    expect(service.calls).toEqual([{ text: PROBABLE, ids: [id] }]);
    expect(action).toMatchObject({ type: 'resolved', resolution: { confidence: 'exact' } });
  });

  it('rejects an unknown id from the AI and falls back to the manual alternatives (9.3)', async () => {
    const service = createFakeLocationService({ ok: true, result: { candidates: [{ id: 'LM-XX-FAKE-99', confidence: 'exact' }] } });
    const action = await resolveText(PROBABLE, testIndex, service, 'a1', noop);
    expect(action.type).toBe('ai-failed');
    if (action.type === 'ai-failed') expect(action.message).toContain('could not check');
  });

  it('keeps the text and offers the manual alternatives when the AI is unavailable', async () => {
    const action = await resolveText(PROBABLE, testIndex, never, 'a1', noop);
    expect(action.type).toBe('ai-failed');
    if (action.type === 'ai-failed') expect(action.candidates?.length).toBe(1);
  });

  it('never offers a fire exit or fire stair', async () => {
    const action = await resolveText('fire exit', testIndex, never, 'a1', noop);
    if (action.type === 'resolved') {
      for (const c of action.resolution.candidates) expect(c.id).not.toMatch(/-(EXIT|FSTAIR)-/);
    }
  });
});
