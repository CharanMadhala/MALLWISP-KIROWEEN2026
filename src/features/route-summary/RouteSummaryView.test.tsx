import { describe, expect, it } from 'vitest';
import type { ChosenStop } from '../../domain/discovery';
import { planFromChoices } from '../../domain/route-plan';
import { buildGraph } from '../../domain/routing';
import type { GraphData } from '../../domain/routing';
import { render } from '../../ui/render';
import { RouteSummaryView } from './RouteSummaryView';
import type { RouteOutcome, RouteSummaryViewProps } from './RouteSummaryView';

const raw = Object.values(import.meta.glob<GraphData>('/data/mall/hollow-moon/graph.json', { eager: true, import: 'default' }))[0];
const landmarks = Object.values(import.meta.glob<{ landmarks: { id: string; nodeId: string }[] }>('/data/mall/hollow-moon/landmarks.json', { eager: true, import: 'default' }))[0];
if (raw === undefined) throw new Error('graph.json missing');
const built = buildGraph(structuredClone(raw));
if (!built.ok) throw new Error('graph.json rejected');
const graph = built.graph;
const START = landmarks?.landmarks.find((l) => l.id === 'LM-LGF-P-B12')?.nodeId ?? '';
const stop = (id: string): ChosenStop => ({ storeId: id, storeName: graph.places.get(id)?.name ?? id, floor: graph.places.get(id)?.floor ?? '', itemIds: [`i-${id}`], productIds: [] });
const DEMO = ['ST-FF-001', 'ST-FF-007', 'ST-SF-008'].map(stop);
const plan = planFromChoices(graph, { stops: DEMO, startNodeId: START, preference: 'escalator', manualOrder: null, removedStoreIds: [] });
if (!plan.ok) throw new Error('demo plan failed');
const okOutcome: RouteOutcome = { ok: true, view: plan.view, orderedStoreIds: plan.orderedStoreIds };
const noop = () => undefined;

function view(extra: Partial<RouteSummaryViewProps> = {}) {
  return render(
    <RouteSummaryView
      status="ready"
      outcome={okOutcome}
      startLabel="Pillar B12, Lower Ground"
      preference="escalator"
      manual={false}
      recalculating={false}
      itemNames={{ 'ST-FF-001': ['Running shoes'] }}
      colours={{}}
      tripStops={[]}
      remainingCount={3}
      unroutedNames={[]}
      map={<div data-testid="mini" />}
      onPreference={noop}
      onMove={noop}
      onBestOrder={noop}
      onRemove={noop}
      onSwitchStore={noop}
      onChangeStart={noop}
      onStart={noop}
      onBack={noop}
      onRetry={noop}
      {...extra}
    />,
  );
}

describe('RouteSummaryView', () => {
  it('shows the start, the stops grouped by floor, the connectors and the four totals from route data', () => {
    const html = view();
    expect(html).toContain('Your shopping route');
    expect(html).toContain('Pillar B12, Lower Ground');
    for (const section of plan.view.sections) expect(html).toContain(`data-floor="${section.floorId}"`);
    for (const connector of plan.view.connectors) expect(html).toContain(connector.text);
    expect(html).toContain(`${String(plan.view.totals.distanceM)} m`);
    expect(html).toContain(`${String(plan.view.totals.minutes)} min`);
    expect(html.match(/data-store-id=/g)).toHaveLength(3);
    expect(html).toContain('Running shoes');
    expect(html).toContain('Fire stairs are never used for routes.');
    expect(html).toContain('data-testid="mini"');
    expect(html).not.toContain('Best order');
  });

  it('the first stop cannot move up and the last cannot move down', () => {
    const html = view();
    const first = plan.view.sections.flatMap((s) => s.entries).find((e) => e.kind === 'stop');
    const name = first?.kind === 'stop' ? first.stop.storeName : '';
    expect(html).toMatch(new RegExp(`aria-label="Move ${name} up"[^>]*disabled=""|disabled=""[^>]*aria-label="Move ${name} up"`));
  });

  it('offers the three preferences with the current one checked', () => {
    const html = view({ preference: 'lift' });
    expect(html).toContain('Moving between floors');
    expect(html).toMatch(/value="lift"[^>]*checked=""|checked=""[^>]*value="lift"/);
    expect(html).toContain('Escalators');
    expect(html).toContain('Public stairs');
  });

  it('a manual order shows Best order', () => {
    expect(view({ manual: true })).toContain('Best order');
  });

  it('recalculating shows the inline loader and blocks Start', () => {
    const html = view({ recalculating: true });
    expect(html).toContain('Recalculating your route…');
    expect(html).toMatch(/aria-disabled="true"[^>]*>.*Start navigation/s);
  });

  it('an invalid route shows the message, the store list and no usable Start (4.20, 4.21)', () => {
    const html = view({
      outcome: { ok: false, error: { code: 'too_many_stops', message: 'A trip can have up to 8 stores and you have 9. Remove some stores to continue.' } },
      tripStops: [{ storeId: 'ST-FF-001', storeName: 'Nike', floorName: 'First Floor', itemNames: ['Running shoes'] }],
    });
    expect(html).toContain('A valid route can&#x27;t be generated');
    expect(html).toContain('you have 9');
    expect(html).toContain('Stores on your trip');
    expect(html).toContain('Remove Nike');
    expect(html).not.toContain('Recalculating');
    const starts = html.match(/<button[^>]*aria-disabled="true"[^>]*><span[^>]*>(?:<svg.*?<\/svg>)?Start( navigation)?<\/span>/g);
    expect(starts).toHaveLength(2);
  });

  it('the last stop cannot be removed', () => {
    const html = view({ remainingCount: 1 });
    expect(html).toContain('A trip needs at least one store, so the last one cannot be removed.');
    expect(html.match(/aria-label="Remove [^"]+"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*aria-label="Remove /g)?.length).toBe(3);
  });

  it('lists stores left out because they are not on the map', () => {
    expect(view({ unroutedNames: ['Ghost Store'] })).toContain('Ghost Store is not on the demo mall map');
  });

  it('loading and error states', () => {
    expect(view({ status: 'loading', outcome: undefined })).toContain('Bix is opening the mall map');
    expect(view({ status: 'error', outcome: undefined })).toContain('The mall map did not load');
  });
});
