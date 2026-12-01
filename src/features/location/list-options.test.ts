import { describe, expect, it } from 'vitest';
import { listOptions, listOptionsPage, MAX_LIST_OPTIONS } from './list-options';
import { testIndex } from './test-index';

describe('listOptions', () => {
  it('lists stores and facilities of one floor without pillars, fire stairs or fire exits', () => {
    const all = listOptions(testIndex, 'LGF', '');
    expect(all.length).toBeGreaterThan(5);
    for (const c of all) {
      expect(c.floor).toBe('LGF');
      expect(c.id).not.toMatch(/-P-|-EXIT-|-FSTAIR-/);
    }
  });

  it('finds a pillar only through the search box', () => {
    expect(listOptions(testIndex, 'LGF', 'B12').map((c) => c.id)).toContain('LM-LGF-P-B12');
    expect(listOptions(testIndex, 'LGF', '').map((c) => c.id)).not.toContain('LM-LGF-P-B12');
  });

  it('filters by name and never mixes floors', () => {
    const lifts = listOptions(testIndex, 'FF', 'lift');
    expect(lifts.length).toBeGreaterThan(0);
    expect(lifts.every((c) => c.floor === 'FF' && /lift/i.test(c.name))).toBe(true);
  });

  it('reports how many matches the cap cut off', () => {
    const page = listOptionsPage(testIndex, 'LGF', '');
    expect(page.options.length).toBeLessThanOrEqual(MAX_LIST_OPTIONS);
    expect(page.total).toBeGreaterThanOrEqual(page.options.length);
  });
});
