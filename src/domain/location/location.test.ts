import { describe, expect, it } from 'vitest';

import { buildLocationIndex, resolveLocation, snapToNode, validateAiChoice } from './index';
import type { LandmarkInput, LocationSource, PlaceInput, StoreInput, FloorInput } from './types';
import { detectFloor } from './floor';
import { parsePillar } from './pillar';
import { dice } from './search';
import { normalise } from './normalise';

const read = (name: string): unknown => Object.values(import.meta.glob<unknown>('/data/mall/hollow-moon/*.json', { eager: true, import: 'default' })).find((_, i) => Object.keys(import.meta.glob('/data/mall/hollow-moon/*.json'))[i]?.endsWith(`/${name}.json`));
const landmarks = (read('landmarks') as { landmarks: LandmarkInput[] }).landmarks;
const stores = (read('stores') as { stores: StoreInput[] }).stores;
const graph = read('graph') as { places: PlaceInput[]; nodes: { id: string; floor: string; x: number; y: number; kind: string }[] };
const floors = (read('floors') as { floors: FloorInput[] }).floors;
const source: LocationSource = { landmarks, stores, places: graph.places, floors };
const index = buildLocationIndex(source);
const ids = (r: { candidates: { id: string }[] }): string[] => r.candidates.map((c) => c.id);

describe('helpers', () => {
  it('normalises text', () => {
    expect(normalise("  I'm on the 1st FLOOR!! \u0007")).toBe('im on the first floor');
  });
  it('detects floor words', () => {
    expect(detectFloor('in the basement near b12')).toEqual({ floorId: 'LGF', rest: 'in the near b12' });
    expect(detectFloor('lower ground lift').floorId).toBe('LGF');
    expect(detectFloor('upper ground').floorId).toBe('UGF');
    expect(detectFloor('ground floor').floorId).toBe('UGF');
    expect(detectFloor('second floor').floorId).toBe('SF');
    expect(detectFloor('food court floor').floorId).toBe('TF');
    expect(detectFloor('near the lift').floorId).toBeUndefined();
  });
  it('parses pillars', () => {
    for (const t of ['b12', 'b 12', 'pillar b 12', 'near pillar b12 please']) expect(parsePillar(t)).toEqual({ column: 'B', row: 12, valid: true });
    expect(parsePillar('pillar b15')?.valid).toBe(false);
    expect(parsePillar('pillar z99')?.valid).toBe(false);
    expect(parsePillar('z99')).toBeUndefined();
    expect(parsePillar('near the lift')).toBeUndefined();
  });
  it('scores similar strings with dice', () => {
    expect(dice('lifestyle', 'lifestyle')).toBe(1);
    expect(dice('lifestyl', 'lifestyle')).toBeGreaterThan(0.82);
    expect(dice('nike', 'adidas')).toBeLessThan(0.3);
  });
});

describe('index', () => {
  it('excludes fire stairs, fire exits and unroutable landmarks, keeps pillars apart', () => {
    for (const c of index.byId.values()) {
      expect(c.id).not.toMatch(/-FSTAIR-|-EXIT-/);
    }
    expect(index.entries.every((e) => !e.candidate.id.includes('-P-'))).toBe(true);
    expect(index.pillars.size).toBe(212);
    expect(index.byId.has('ST-FF-001')).toBe(true);
  });
});

describe('resolveLocation', () => {
  it('SC-PILLAR-01: basement near pillar B12 resolves exactly with no AI', () => {
    const r = resolveLocation("I'm in the basement near pillar B12", index);
    expect(r.confidence).toBe('exact');
    expect(ids(r)).toEqual(['LM-LGF-P-B12']);
    expect(r.needsAi).toBe(false);
    expect(r.candidates[0]?.nodeId).toBe('LGF-N075');
  });
  it('resolves other pillar spellings on a known floor', () => {
    for (const t of ['lower ground b-12', 'LGF b 12', 'pillar b12 basement']) expect(ids(resolveLocation(t, index))).toEqual(['LM-LGF-P-B12']);
  });
  it('a pillar without a floor is ambiguous across floors and asks for the floor', () => {
    const r = resolveLocation('pillar B12', index);
    expect(['exact', 'ambiguous']).toContain(r.confidence);
    if (r.confidence === 'ambiguous') {
      expect(r.question).toMatch(/floor/);
      expect(r.candidates.every((c) => c.id.endsWith('-P-B12'))).toBe(true);
    }
  });
  it('a pillar that does not exist is none', () => {
    for (const t of ['pillar B15', 'basement pillar Z99', 'pillar A0']) {
      const r = resolveLocation(t, index);
      expect(r.confidence).toBe('none');
      expect(r.needsAi).toBe(false);
    }
  });
  it('SC-AMBIG-01: "I am near the lift" offers lifts and asks which', () => {
    const r = resolveLocation('I am near the lift', index);
    expect(r.confidence).toBe('ambiguous');
    expect(r.candidates.length).toBeGreaterThanOrEqual(2);
    expect(r.candidates.length).toBeLessThanOrEqual(15);
    expect(r.candidates.every((c) => c.id.includes('-LIFT-'))).toBe(true);
    expect(r.question).toMatch(/lift/i);
    expect(r.needsAi).toBe(false);
    // Every floor with lifts stays represented even though the list is capped (regression: UGF lifts were dropped).
    const allLiftFloors = new Set(landmarks.filter((l) => l.type === 'LIFT' && l.routable).map((l) => l.floor));
    expect(new Set(r.candidates.map((c) => c.floor))).toEqual(allLiftFloors);
    expect(r.question).toMatch(/floor/i);
    expect(ids(resolveLocation('I am near the lift on the second floor', index)).every((id) => id.startsWith('LM-SF-LIFT'))).toBe(true);
  });
  it('resolves a store name with its floor and uses the store entrance', () => {
    const r = resolveLocation('I am outside Nike on the first floor', index);
    expect(r.confidence).toBe('exact');
    expect(ids(r)).toEqual(['ST-FF-001']);
    expect(r.candidates[0]?.kind).toBe('store');
  });
  it('a store on two floors asks which floor', () => {
    const r = resolveLocation('Hollow Brew Cafe', index);
    expect(r.confidence).toBe('ambiguous');
    expect(r.question).toMatch(/floor/);
    expect(resolveLocation('Hollow Brew Cafe second floor', index).candidates.length).toBeLessThanOrEqual(1);
  });
  it('a close misspelling is probable and may use the AI', () => {
    const r = resolveLocation('near Skecher', index);
    expect(r.confidence).toBe('probable');
    expect(r.needsAi).toBe(true);
    expect(r.candidates).toHaveLength(1);
  });
  it('no match, empty text, long text and floor-only text are none without AI', () => {
    for (const t of ['', '   ', 'xqzv wplk', 'I am on the second floor', 'a'.repeat(1001)]) {
      const r = resolveLocation(t, index);
      expect(r.confidence).toBe('none');
      expect(r.needsAi).toBe(false);
      expect(r.question).toBeTruthy();
    }
  });
  it('never offers fire stairs or fire exits, even when asked', () => {
    for (const t of ['fire exit', 'fire stairs', 'emergency stairs first floor', 'exit']) {
      expect(ids(resolveLocation(t, index)).filter((id) => /-(FSTAIR|EXIT)-/.test(id))).toEqual([]);
    }
  });
  it('property: every returned id is in the index and shortlists never exceed 15', () => {
    const samples = ['lift', 'stairs', 'escalator', 'toilet', 'seating', 'food', 'atrium', 'bridge', 'entrance', 'cafe', 'store', 'pillar a1', 'b 7 sf', 'near the food court', 'shoe', 'puma store', ''];
    for (const t of samples) {
      const r = resolveLocation(t, index);
      expect(r.candidates.length).toBeLessThanOrEqual(15);
      for (const c of r.candidates) expect(index.byId.get(c.id)).toEqual(c);
    }
  });
  it('is deterministic', () => {
    expect(resolveLocation('I am near the lift', index)).toEqual(resolveLocation('I am near the lift', index));
  });
});

describe('validateAiChoice', () => {
  const shortlist = resolveLocation('I am near the lift', index).candidates;
  const [a, b, c] = shortlist;
  it('keeps shortlist ids in shortlist order and drops the rest', () => {
    const r = validateAiChoice({ candidates: [{ id: b?.id ?? '', confidence: 'probable' }, { id: 'LM-XX-LIFT-99', confidence: 'exact' }, { id: a?.id ?? '', confidence: 'probable' }] }, shortlist);
    expect(ids(r)).toEqual([a?.id, b?.id]);
    expect(r.confidence).toBe('ambiguous');
    expect(r.needsAi).toBe(false);
  });
  it('a single kept id keeps its confidence', () => {
    const r = validateAiChoice({ candidates: [{ id: c?.id ?? '', confidence: 'exact' }] }, shortlist);
    expect(r.confidence).toBe('exact');
    expect(ids(r)).toEqual([c?.id]);
  });
  it('rejects an unknown id: result is none', () => {
    const r = validateAiChoice({ candidates: [{ id: 'LM-FF-LIFT-99', confidence: 'exact' }], question: 'Which?' }, shortlist);
    expect(r.confidence).toBe('none');
    expect(r.candidates).toEqual([]);
  });
});

describe('snapToNode', () => {
  const nodes = graph.nodes;
  it('snaps to the nearest non-fire node on the floor', () => {
    const target = nodes.find((n) => n.floor === 'FF' && n.kind === 'CORRIDOR');
    expect(target).toBeDefined();
    const snapped = snapToNode({ x: (target?.x ?? 0) + 1, y: target?.y ?? 0 }, 'FF', nodes);
    expect(snapped).toBeDefined();
    const node = nodes.find((n) => n.id === snapped?.nodeId);
    expect(node?.floor).toBe('FF');
    expect(node?.kind).not.toBe('FIRE');
  });
  it('rejects taps more than 12 m from any node and never returns fire nodes', () => {
    expect(snapToNode({ x: -500, y: -500 }, 'FF', nodes)).toBeUndefined();
    const fire = nodes.find((n) => n.kind === 'FIRE' && n.floor === 'LGF');
    const only = [fire].flatMap((n) => (n === undefined ? [] : [n]));
    expect(snapToNode({ x: fire?.x ?? 0, y: fire?.y ?? 0 }, 'LGF', only)).toBeUndefined();
  });
  it('ignores nodes on other floors', () => {
    expect(snapToNode({ x: 70, y: 45 }, 'XX', nodes)).toBeUndefined();
  });
});
