import { BookOpen, Clapperboard, Coffee, Gem, Gift, Glasses, Footprints, Puzzle, ShoppingBasket, Shirt, Smartphone, Sparkles } from 'lucide-react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { createElement } from 'react';

/** One Lucide glyph per category group, so the category is never carried by colour alone. */
const ICONS: Record<string, LucideIcon> = {
  electronics: Smartphone,
  supermarket: ShoppingBasket,
  beauty: Sparkles,
  services: Glasses,
  'home-gifts': Gift,
  'food-beverage': Coffee,
  fashion: Shirt,
  'accessories-jewellery': Gem,
  'footwear-sports': Footprints,
  'books-stationery': BookOpen,
  cinema: Clapperboard,
  'toys-entertainment': Puzzle,
};

function categoryIcon(group: string | undefined): LucideIcon {
  return (group !== undefined && ICONS[group]) || Glasses;
}

/** The Lucide icon for a category group. `createElement` keeps the lookup out of the render-time component rule. */
export function CategoryIcon({ group, ...props }: LucideProps & { group: string | undefined }) {
  return createElement(categoryIcon(group), props);
}

export const ICON_GROUPS = Object.keys(ICONS);
