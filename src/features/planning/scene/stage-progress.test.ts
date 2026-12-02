import { describe, expect, it } from 'vitest';
import { glideStep, laneLoop, segmentStates } from './stage-progress';

describe('segmentStates', () => {
  it('ticks finished stages and marks only the running one active', () => {
    expect(segmentStates(2, 'running', 4)).toEqual(['done', 'done', 'active', 'waiting']);
  });
  it('has no active segment when planning is done or failed', () => {
    expect(segmentStates(4, 'done', 4)).toEqual(['done', 'done', 'done', 'done']);
    expect(segmentStates(1, 'failed', 4)).toEqual(['done', 'waiting', 'waiting', 'waiting']);
  });
});

describe('glideStep', () => {
  it('follows the real stage and reaches the end only when done', () => {
    expect(glideStep(0, 'running', 4)).toBe(0);
    expect(glideStep(3, 'running', 4)).toBe(3);
    expect(glideStep(4, 'done', 4)).toBe(4);
    expect(glideStep(9, 'running', 4)).toBe(4);
  });
  it('stays where it failed', () => {
    expect(glideStep(2, 'failed', 4)).toBe(2);
  });
});

describe('laneLoop', () => {
  it('is empty without stores and repeats enough to loop', () => {
    expect(laneLoop([])).toEqual([]);
    const loop = laneLoop([{ storeId: 'a', name: 'A', group: undefined }], 6);
    expect(loop.length).toBeGreaterThanOrEqual(12);
    expect(loop.length % 2).toBe(0);
  });
});
