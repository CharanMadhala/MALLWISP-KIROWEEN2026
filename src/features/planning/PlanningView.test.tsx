import { describe, expect, it } from 'vitest';
import type { ChosenStop } from '../../domain/discovery';
import { buildGraph } from '../../domain/routing';
import type { GraphData } from '../../domain/routing';
import { render } from '../../ui/render';
import { runPlanner } from './planner';
import { PlanningView } from './PlanningView';
import type { PlanningViewProps } from './PlanningView';

const raw = Object.values(import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' }))[0];
if (raw === undefined) throw new Error('graph.json missing');
const built = buildGraph(structuredClone(raw));
if (!built.ok) throw new Error('graph.json rejected');
const graph = built.graph;
const landmarks = Object.values(import.meta.glob<{ landmarks: { id: string; nodeId: string }[] }>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' }))[0];
const start = landmarks?.landmarks.find((l) => l.id === 'LM-LGF-P-B12')?.nodeId ?? '';
const stop = (id: string): ChosenStop => ({ storeId: id, storeName: graph.places.get(id)?.name ?? id, floor: graph.places.get(id)?.floor ?? '', itemIds: [], productIds: [] });
const input = { stops: ['ST-FF-001', 'ST-SF-008'].map(stop), startNodeId: start, preference: 'escalator' as const, manualOrder: null, removedStoreIds: [] };
const noop = () => undefined;

function view(extra: Partial<PlanningViewProps>) {
  return render(
    <PlanningView
      status="ready"
      run={runPlanner(graph, input)}
      stage={0}
      planner="running"
      floorNames={{ FF: 'First Floor', SF: 'Second Floor' }}
      colours={{}}
      onSkip={noop}
      onSeeRoute={noop}
      onChangeStart={noop}
      onChangeStores={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('PlanningView', () => {
  it('while running: the stage title, the four stages with their state, Skip animation and no See my route', () => {
    const html = view({ stage: 1 });
    expect(html).toContain('Arranging your destinations…');
    expect(html).toContain('Finding your stores<span');
    expect(html).toContain('(done)');
    expect(html).toContain('(in progress)');
    expect(html.match(/\(waiting\)/g)).toHaveLength(2);
    expect(html).toContain('Skip animation');
    expect(html).not.toContain('See my route');
    expect(html).toContain('data-night');
  });

  it('the demo run succeeds', () => {
    expect(runPlanner(graph, input).ok).toBe(true);
  });

  it('when done: every stage ticked, the stops in order with floor and distance, and See my route', () => {
    const html = view({ stage: 4, planner: 'done' });
    expect(html).toContain('Your route is ready');
    expect(html.match(/\(done\)/g)).toHaveLength(4);
    expect(html).toContain('See my route');
    expect(html).not.toContain('Skip animation');
    expect(html).toMatch(/m from start/);
    expect(html).toContain('First Floor');
    expect(html).toMatch(/\d+ stops · \d+ m · about \d+ minute/);
  });

  it('when failed: the message, Choose another store and Change start, and no See my route', () => {
    const run = runPlanner(graph, { ...input, startNodeId: 'LGF-N999' });
    const html = view({ run, stage: 1, planner: 'failed' });
    expect(html).toContain("Something doesn&#x27;t connect");
    expect(html).toContain('A valid route can&#x27;t be made');
    expect(html).toContain('Choose another store');
    expect(html).toContain('Change start');
    expect(html).toContain('(problem)');
    expect(html).not.toContain('See my route');
  });

  it('loading and error states', () => {
    expect(view({ status: 'loading', run: undefined })).toContain('Bix is opening the mall map');
    const error = view({ status: 'error', run: undefined });
    expect(error).toContain('The mall map did not load');
    expect(error).toContain('Try again');
  });
});
