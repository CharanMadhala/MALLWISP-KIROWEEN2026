// mallwisp-test-seam
// Test-only. `loadLazyMall` imports this file only when `import.meta.env.MODE === 'gallery'`, a build-time constant, so
// the production build contains neither this code nor the branch that loads it. Playwright asks for a named patch with
// `window.__mallwispTestSeam = 'no-connectors'` (addInitScript). Only the names below exist; the page never supplies data.
import type { GraphData } from '../../../domain/routing';

export type TestPatchName = 'no-connectors';

declare global {
  interface Window {
    __mallwispTestSeam?: string;
  }
}

const PATCHES: Readonly<Record<TestPatchName, (graph: GraphData) => GraphData>> = {
  // Every lift, escalator and staircase is removed, so a trip that needs another floor cannot be planned.
  'no-connectors': (graph) => ({ ...graph, connectors: [] }),
};

function isPatchName(name: string): name is TestPatchName {
  return Object.hasOwn(PATCHES, name);
}

/** Returns the graph unchanged unless a known patch name was requested. */
export function applyTestPatch(graph: GraphData, requested: string | undefined): GraphData {
  return requested !== undefined && isPatchName(requested) ? PATCHES[requested](graph) : graph;
}

export function requestedTestPatch(): string | undefined {
  return typeof window === 'undefined' ? undefined : window.__mallwispTestSeam;
}
