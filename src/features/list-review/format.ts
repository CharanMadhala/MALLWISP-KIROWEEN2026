import { STORE_CATEGORY, UNKNOWN_CATEGORY, UNSUPPORTED_CATEGORY, VISIT_CATEGORY } from '../../domain/shopping/types';

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatRupees(value: number): string {
  return RUPEES.format(value);
}

function sentenceCase(text: string): string {
  const spaced = text.replace(/-/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** A readable category line: `footwear.running-shoes` becomes "Footwear · Running shoes". */
export function categoryLabel(category: string): string {
  if (category === UNKNOWN_CATEGORY) return 'Added by you';
  if (category === UNSUPPORTED_CATEGORY) return 'Not in the demo catalogue';
  if (category === STORE_CATEGORY) return 'Products from one store';
  if (category === VISIT_CATEGORY) return 'Place to visit';
  return category.split('.').map(sentenceCase).join(' · ');
}

/** "Nike or Adidas", "Nike, Adidas or Puma", or an empty string. */
export function brandsLabel(brands: readonly string[]): string {
  if (brands.length <= 1) return brands.join('');
  return `${brands.slice(0, -1).join(', ')} or ${brands[brands.length - 1] ?? ''}`;
}
