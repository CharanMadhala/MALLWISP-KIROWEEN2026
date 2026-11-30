import { describe, expect, it } from 'vitest';

import { extractCheckpoints } from './checkpoints';
import { buildInstructions, nearestLandmark, sideOf } from './instructions';
import { planRoute } from './plan-route';
import { chainGraph } from './test-support/chain-graph';
import type { ChainOptions, Point } from './test-support/chain-graph';
import { miniGraph } from './test-support/fixtures';
import type { Instruction, RouteRequest } from './types';

function textsOf(points: Point[], options?: ChainOptions): Instruction[] {
  const chain = chainGraph(points, options);
  const checkpoints = extractCheckpoints(chain.graph, chain.nodeIds[0] ?? '', chain.steps);
  return buildInstructions(chain.graph, chain.nodeIds[0] ?? '', chain.steps, checkpoints, chain.destination);
}

const texts = (list: Instruction[]): string[] => list.map((i) => i.text);

function legOf(req: RouteRequest) {
  const result = planRoute(miniGraph(), req);
  if (!result.ok) throw new Error(result.error.code);
  const leg = result.route.legs[0];
  if (leg === undefined) throw new Error('expected a leg');
  return leg;
}

describe('sideOf', () => {
  it('gives right for a positive cross product (y points south)', () => {
    // Heading east, then south: cross = 1 x 1 - 0 x 0 = +1, which is a right turn.
    expect(sideOf({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe('right');
  });

  it('gives left for a negative cross product', () => {
    expect(sideOf({ x: 1, y: 0 }, { x: 0, y: -1 })).toBe('left');
  });

  it('gives ahead for a zero cross product, straight on or reversed', () => {
    expect(sideOf({ x: 1, y: 0 }, { x: 5, y: 0 })).toBe('ahead');
    expect(sideOf({ x: 1, y: 0 }, { x: -5, y: 0 })).toBe('ahead');
  });
});

describe('turn instructions', () => {
  const corner = (turnY: number): Point[] => [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 20, y: turnY },
  ];

  it('turns right when the route bends south after heading east', () => {
    expect(texts(textsOf(corner(20))).slice(0, 2)).toEqual(['Walk 20 m', 'Turn right']);
  });

  it('turns left when the route bends north after heading east', () => {
    expect(texts(textsOf(corner(-20))).slice(0, 2)).toEqual(['Walk 20 m', 'Turn left']);
  });

  it('adds no turn text at a junction where the heading does not change', () => {
    const list = textsOf(
      [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 40, y: 0 },
      ],
      { spurs: { 1: { x: 20, y: 10 } }, corridors: ['R1', 'R2'] },
    );
    expect(list.some((i) => i.kind === 'turn')).toBe(false);
    // The junction is still a checkpoint, so the walk is split: 20 m, then 20 m to the arrival.
    expect(texts(list)).toEqual(['Walk 20 m', 'Walk 20 m', 'Arrived at Target Store']);
  });
});

describe('landmarks', () => {
  const corner: Point[] = [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
    { x: 20, y: 20 },
  ];
  const turnText = (landmarks: ChainOptions['landmarks']): string[] =>
    texts(textsOf(corner, { landmarks })).filter((t) => t.startsWith('Turn'));

  it('names a landmark inside 10 m and ignores one outside', () => {
    expect(turnText([{ id: 'LM-LGF-A', name: 'Kiosk', x: 20, y: 3 }])).toEqual(['Turn right at Kiosk']);
    expect(turnText([{ id: 'LM-LGF-A', name: 'Kiosk', x: 20, y: -10 }])).toEqual(['Turn right at Kiosk']);
    expect(turnText([{ id: 'LM-LGF-A', name: 'Kiosk', x: 20, y: -10.1 }])).toEqual(['Turn right']);
  });

  it('prefers the nearest landmark', () => {
    expect(
      turnText([
        { id: 'LM-LGF-A', name: 'Far', x: 20, y: -8 },
        { id: 'LM-LGF-B', name: 'Near', x: 20, y: -2 },
      ]),
    ).toEqual(['Turn right at Near']);
  });

  it('breaks distance ties by the lowest place ID', () => {
    expect(
      turnText([
        { id: 'LM-LGF-B', name: 'Second', x: 25, y: 0 },
        { id: 'LM-LGF-A', name: 'First', x: 15, y: 0 },
      ]),
    ).toEqual(['Turn right at First']);
  });

  it('never uses the destination as a landmark in its own leg', () => {
    const chain = chainGraph(corner, { destination: { x: 20, y: 22 } });
    expect(nearestLandmark(chain.graph, 'LGF-N003')?.id).toBe(chain.destinationId);
    expect(nearestLandmark(chain.graph, 'LGF-N003', chain.destinationId)).toBeNull();
    expect(texts(buildInstructions(chain.graph, 'LGF-N001', chain.steps, extractCheckpoints(chain.graph, 'LGF-N001', chain.steps), chain.destination))[1]).toBe('Turn right');
  });

  it('ignores places on another floor', () => {
    // Atlas Books (ST-LGF-001) is 7 m from FF-N005 in plan, but on LGF.
    const leg = legOf({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'lift', order: 'optimise' });
    expect(leg.instructions[2]?.text).toBe('Walk 20 m');
  });
});

describe('walk instructions', () => {
  const east = (lengthM: number): Point[] => [
    { x: 0, y: 0 },
    { x: lengthM, y: 0 },
  ];

  it('rounds the distance to 10 m and gives walks of 5 m or more a text', () => {
    expect(texts(textsOf(east(5)))[0]).toBe('Walk 10 m');
    expect(texts(textsOf(east(14.9)))[0]).toBe('Walk 10 m');
    expect(texts(textsOf(east(15)))[0]).toBe('Walk 20 m');
    expect(textsOf(east(15))[0]?.distanceM).toBe(20);
  });

  it('skips a walk of less than 5 m', () => {
    expect(texts(textsOf(east(4.9)))).toEqual(['Arrived at Target Store']);
  });

  it('merges edges without a checkpoint into one walk instruction', () => {
    const list = textsOf([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 },
    ]);
    expect(texts(list)).toEqual(['Walk 30 m', 'Arrived at Target Store']);
  });

  it('adds a landmark to the walk when one is near the checkpoint', () => {
    const list = textsOf(east(20), { landmarks: [{ id: 'LM-LGF-A', name: 'Fountain', x: 22, y: 4 }] });
    expect(list[0]?.text).toBe('Walk 20 m towards Fountain');
  });
});

describe('arrival instructions', () => {
  const heading = (dest: Point): string[] =>
    texts(textsOf([{ x: 0, y: 0 }, { x: 20, y: 0 }], { destination: dest }));

  it('puts the store on the right when it lies south of an eastward approach', () => {
    expect(heading({ x: 20, y: 5 })).toEqual(['Walk 20 m', 'Target Store is on your right']);
  });

  it('puts the store on the left when it lies north of an eastward approach', () => {
    expect(heading({ x: 20, y: -5 })).toEqual(['Walk 20 m', 'Target Store is on your left']);
  });

  it('says arrived when the store is straight ahead or at the entrance', () => {
    expect(heading({ x: 25, y: 0 })).toEqual(['Walk 20 m', 'Arrived at Target Store']);
    expect(heading({ x: 20, y: 0 })).toEqual(['Walk 20 m', 'Arrived at Target Store']);
  });

  it('says arrived for a leg with no steps', () => {
    expect(texts(textsOf([{ x: 0, y: 0 }]))).toEqual(['Arrived at Target Store']);
  });
});

describe('connector instructions on the fixture', () => {
  const single = (startNodeId: string, stopId: string, preference: RouteRequest['preference']) =>
    legOf({ startNodeId, stopIds: [stopId], preference, order: 'optimise' }).instructions.map((i) => i.text);

  it('names the connector, direction and floor', () => {
    expect(single('LGF-N010', 'LM-UGF-ESC-01', 'escalator')).toEqual([
      'Take the escalator up to Upper Ground Floor',
      'Arrived at the escalator',
    ]);
    expect(single('UGF-N011', 'LM-LGF-STAIR-01', 'stairs')).toEqual([
      'Take the stairs down to Lower Ground Floor',
      'Arrived at the stairs',
    ]);
  });

  it('gives one instruction for a lift ride over two floors', () => {
    expect(single('LGF-N009', 'LM-FF-LIFT-01', 'lift')).toEqual(['Take the lift up to First Floor', 'Arrived at the lift lobby']);
  });

  it('builds the full multi-floor leg from the hand-derived checkpoints', () => {
    const leg = legOf({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'lift', order: 'optimise' });
    expect(leg.instructions.map((i) => [i.kind, i.text, i.endsAtCheckpoint])).toEqual([
      ['walk', 'Walk 30 m towards the lift lobby', 0],
      ['connector', 'Take the lift up to First Floor', 1],
      ['walk', 'Walk 20 m', 2],
      ['turn', 'Turn left', 2],
      ['walk', 'Walk 10 m', 3],
      ['arrival', 'Dune Toys is on your right', 3],
    ]);
  });

  it('keeps instructions and checkpoints as separate lists that point at each other', () => {
    const leg = legOf({ startNodeId: 'LGF-N013', stopIds: ['ST-FF-001'], preference: 'lift', order: 'optimise' });
    const checkpointKinds = new Set<string>(leg.checkpoints.map((c) => c.kind));
    const instructionKinds = new Set<string>(leg.instructions.map((i) => i.kind));
    for (const kind of instructionKinds) expect(checkpointKinds.has(kind)).toBe(kind === 'turn');
    expect(leg.instructions.at(-1)?.kind).toBe('arrival');
    expect(leg.checkpoints.at(-1)?.kind).toBe('destination');
    for (const instruction of leg.instructions) {
      expect(leg.checkpoints.some((c) => c.index === instruction.endsAtCheckpoint)).toBe(true);
    }
  });
});
