import type { LucideIcon } from 'lucide-react';
import type { Grade } from '../../domain/discovery';
import { Footprints, Gift, Package, Shirt } from '../../ui/icons';

/** Text shown on the match badge. */
export const GRADE_LABEL: Readonly<Record<Grade, string>> = {
  exact: 'Exact match',
  'different-brand': 'Different brand',
  approximate: 'Approximate match',
  'over-budget': 'Over budget',
};

/** `footwear.running-shoes` becomes "Running shoes". */
export function categoryTitle(category: string): string {
  const last = (category.split('.').pop() ?? category).replace(/-/g, ' ');
  return last.charAt(0).toUpperCase() + last.slice(1);
}

/** `giftType` becomes "Gift type". */
export function attributeLabel(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function iconFor(category: string): LucideIcon {
  const group = category.split('.')[0] ?? '';
  if (group === 'footwear') return Footprints;
  if (group === 'apparel') return Shirt;
  if (group === 'gifts') return Gift;
  return Package;
}
