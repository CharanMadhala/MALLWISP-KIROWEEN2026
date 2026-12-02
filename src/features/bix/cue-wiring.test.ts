import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A source-level guard (the app is rendered only in e2e): every cue that the review found unwired is pushed by a real screen.
// Comments are stripped so a commented-out call does not satisfy the guard.
const read = (path: string) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$|\s\/\/.*$/gm, '');

describe('companion cue wiring (docs/testing/f1-semantic-review.md finding 1)', () => {
  it('Store pushes purchased', () => {
    const source = read('src/features/store/StoreScreen.tsx');
    expect(source).toContain('useBixCue(storeCue(');
    expect(source).toContain('markBought()');
  });
  it('Navigation pushes floor-transition, turn and resumed', () => {
    const source = read('src/features/navigation/NavigationScreen.tsx');
    expect(source).toContain('useBixCue(navigationCue(');
    expect(source).toContain("confirm === 'floor'");
    expect(source).toContain('instructionKind: view?.current?.kind');
    expect(source.match(/markResumed\(\)/g)?.length).toBe(2);
  });
  it('the list, discover and route summary screens push empty', () => {
    for (const path of ['list-review/ListScreen', 'discover/DiscoverScreen', 'route-summary/RouteSummaryScreen']) {
      expect(read(`src/features/${path}.tsx`)).toContain('emptyCue(');
    }
  });
});
