import { describe, expect, it } from 'vitest';

import { BIX_MANIFEST } from '../../assets/bix/manifest';
import type { BixPoseEntry } from '../../assets/bix/manifest';
import { deriveCompanion, needsTile, pathState, STATE_TABLE } from './companion-state';
import type { CompanionCue, CompanionState } from './companion-state';

const CUES: CompanionCue[] = ['thinking', 'route-planning', 'route-ready', 'no-route', 'no-match', 'ambiguous', 'error', 'purchased', 'floor-transition', 'turn', 'resumed', 'empty'];
const PATHS = ['/', '/assistant', '/list', '/discover', '/start', '/planning', '/route', '/navigate', '/store/ST-FF-001', '/done', '/nope'];

describe('deriveCompanion', () => {
  it('reaches every state through a cue, the paused flag or a path', () => {
    const seen = new Set<CompanionState>();
    for (const cue of CUES) seen.add(deriveCompanion({ pathname: '/', paused: false, cue }).state);
    for (const pathname of PATHS) seen.add(deriveCompanion({ pathname, paused: false, cue: undefined }).state);
    seen.add(deriveCompanion({ pathname: '/', paused: true, cue: undefined }).state);
    expect([...seen].sort()).toEqual(Object.keys(STATE_TABLE).sort());
  });

  it('reaches all eight approved poses and the three composed expressions', () => {
    const entries = Object.values(STATE_TABLE);
    expect(new Set(entries.map((e) => e.pose))).toEqual(new Set(BIX_MANIFEST.map((e) => e.pose)));
    expect(new Set(entries.map((e) => e.expression))).toEqual(new Set(['none', 'route-planning', 'floor-transition', 'curious']));
  });

  it('keeps every line at ten words or fewer', () => {
    for (const [state, entry] of Object.entries(STATE_TABLE)) {
      expect(entry.line.trim().split(/\s+/).length, state).toBeLessThanOrEqual(10);
    }
  });

  it('maps the documented states to the documented poses', () => {
    const pose = (cue: CompanionCue) => deriveCompanion({ pathname: '/list', paused: false, cue }).pose;
    expect(pose('thinking')).toBe('thinking');
    expect(pose('no-match')).toBe('confused');
    expect(pose('ambiguous')).toBe('confused');
    expect(pose('error')).toBe('confused');
    expect(pose('turn')).toBe('pointing');
    expect(pose('floor-transition')).toBe('flying');
    expect(pose('route-ready')).toBe('celebrating');
    expect(pose('purchased')).toBe('celebrating');
    expect(pose('resumed')).toBe('flying-wave');
    expect(pose('empty')).toBe('resting');
    expect(pose('route-planning')).toBe('thinking');
    expect(deriveCompanion({ pathname: '/', paused: false, cue: undefined }).pose).toBe('friendly-wave');
    expect(deriveCompanion({ pathname: '/planning', paused: false, cue: undefined }).pose).toBe('flying');
  });

  it('puts a cue before paused, and paused before the screen', () => {
    expect(deriveCompanion({ pathname: '/list', paused: true, cue: 'no-match' }).state).toBe('confused');
    expect(deriveCompanion({ pathname: '/list', paused: true, cue: undefined }).state).toBe('paused');
    expect(pathState('/list')).toBe('helper');
  });
});

describe('needsTile', () => {
  it('follows nightApproved in the manifest', () => {
    for (const entry of BIX_MANIFEST) expect(needsTile(entry.pose)).toBe(!entry.nightApproved);
    expect(needsTile('confused')).toBe(true);
    expect(needsTile('thinking')).toBe(false);
  });
  it('uses the manifest it is given and treats unknown poses as needing a tile', () => {
    const custom: BixPoseEntry[] = [{ ...(BIX_MANIFEST[4] as BixPoseEntry), nightApproved: true }];
    expect(needsTile('confused', custom)).toBe(false);
    expect(needsTile('resting', custom)).toBe(true);
  });
});
