import { describe, expect, it } from 'vitest';
import scripted from '../../server/ai/scripted/extraction-demo.json';
import { createDemoItems, isDemoPrompt } from '../../domain/shopping/demo';

describe('demo items and the scripted extraction', () => {
  it('stay in step', () => {
    const entry = scripted.entries.find((e) => e.prompt === 'extraction');
    expect(entry).toBeDefined();
    expect(isDemoPrompt(entry?.input ?? '')).toBe(true);
    const answer = entry?.answer as { items: { name: string; category: string; brands: string[]; budgetRupees?: number }[] };
    expect(answer.items.map((i) => [i.name, i.category, i.brands, i.budgetRupees])).toEqual(
      createDemoItems().map((i) => [i.name, i.category, i.brands, i.budgetRupees]),
    );
  });
});
