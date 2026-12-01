import { normaliseText } from './normalise';
import type { ShoppingItem } from './types';

/** The fixed demo prompt (product.md, Screen 2). */
export const DEMO_PROMPT =
  'I need running shoes under ₹4,000, preferably Nike or Adidas, a formal shirt for office and a birthday gift under ₹2,000.';

export function isDemoPrompt(text: string): boolean {
  return normaliseText(text) === normaliseText(DEMO_PROMPT);
}

/**
 * The demo list: the same three items the scripted extraction returns for the demo prompt
 * (a test keeps the two in step and checks the categories against `categories.json`).
 */
export function createDemoItems(): ShoppingItem[] {
  return [
    {
      id: 'item-1',
      name: 'Running shoes',
      category: 'footwear.running-shoes',
      brands: ['Nike', 'Adidas'],
      budgetRupees: 4000,
      attributes: {},
      flagged: false,
      source: 'demo',
    },
    {
      id: 'item-2',
      name: 'Formal shirt',
      category: 'apparel.formal-shirts',
      brands: [],
      useCase: 'office',
      attributes: { occasion: 'office' },
      flagged: false,
      source: 'demo',
    },
    {
      id: 'item-3',
      name: 'Birthday gift',
      category: 'gifts.birthday',
      brands: [],
      budgetRupees: 2000,
      useCase: 'birthday',
      attributes: {},
      flagged: false,
      source: 'demo',
    },
  ];
}
