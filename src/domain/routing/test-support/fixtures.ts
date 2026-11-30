// Test-only fixture loader. Vite reads the JSON at build time, so no file-system module is needed.
import { buildGraph } from '../build-graph';
import type { Graph, GraphData } from '../types';

const files = import.meta.glob<GraphData>('/data/fixtures/**/*.graph.json', {
  eager: true,
  import: 'default',
});

/** Returns a deep copy so a test can edit the data without changing other tests. */
export function loadFixtureData(kind: 'valid' | 'invalid', name: string): GraphData {
  const data = files[`/data/fixtures/${kind}/${name}.graph.json`];
  if (data === undefined) throw new Error(`Missing fixture ${kind}/${name}`);
  return structuredClone(data);
}

export function loadFixtureGraph(kind: 'valid' | 'invalid', name: string): Graph {
  const built = buildGraph(loadFixtureData(kind, name));
  if (!built.ok) throw new Error(`Fixture ${name} is not a valid graph: ${built.errors.map((e) => e.code).join(', ')}`);
  return built.graph;
}

export function miniData(): GraphData {
  return loadFixtureData('valid', 'routing-mini');
}

export function miniGraph(): Graph {
  return loadFixtureGraph('valid', 'routing-mini');
}
