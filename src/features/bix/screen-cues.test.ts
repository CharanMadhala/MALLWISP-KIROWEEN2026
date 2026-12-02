import { describe, expect, it } from 'vitest';
import { deriveCompanion } from './companion-state';
import { emptyCue, navigationCue, storeCue } from './screen-cues';

const base = { floorPending: false, transitioning: false, resumed: false, instructionKind: undefined } as const;

describe('navigationCue', () => {
  it('is floor-transition while the confirmation is pending or the lift plays', () => {
    expect(navigationCue({ ...base, floorPending: true })).toBe('floor-transition');
    expect(navigationCue({ ...base, transitioning: true, instructionKind: 'turn' })).toBe('floor-transition');
  });
  it('is resumed after a resume, ahead of a turn', () => {
    expect(navigationCue({ ...base, resumed: true, instructionKind: 'turn' })).toBe('resumed');
  });
  it('is turn only for a turn instruction', () => {
    expect(navigationCue({ ...base, instructionKind: 'turn' })).toBe('turn');
    expect(navigationCue({ ...base, instructionKind: 'walk' })).toBeUndefined();
    expect(navigationCue(base)).toBeUndefined();
  });
});

describe('storeCue and emptyCue', () => {
  it('map to the companion cues', () => {
    expect(storeCue(true)).toBe('purchased');
    expect(storeCue(false)).toBeUndefined();
    expect(emptyCue(true)).toBe('empty');
    expect(emptyCue(false, 'no-match')).toBe('no-match');
    expect(emptyCue(true, 'no-match')).toBe('empty');
  });
  it('reach the companion poses they are meant to', () => {
    const pose = (cue: Parameters<typeof deriveCompanion>[0]['cue']) => deriveCompanion({ pathname: '/', paused: false, cue }).pose;
    expect(pose(navigationCue({ ...base, floorPending: true }))).toBe('flying');
    expect(pose(navigationCue({ ...base, resumed: true }))).toBe('flying-wave');
    expect(pose(navigationCue({ ...base, instructionKind: 'turn' }))).toBe('pointing');
    expect(pose(storeCue(true))).toBe('celebrating');
    expect(pose(emptyCue(true))).toBe('resting');
  });
});
