// Builds generic Openverse search queries for a catalogue product (S11, I-19). Brand and model words are never
// used (owner rule: same product type, colour or material where possible; no brand logos).

export interface PhotoProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory?: string | undefined;
  attributes: Readonly<Record<string, string>>;
}

/** A plain product noun per category, used when the product name says nothing about the product (model names). */
const CATEGORY_NOUN: Readonly<Record<string, string>> = {
  'footwear.running-shoes': 'running shoes',
  'footwear.formal-shoes': 'leather shoes',
  'footwear.casual-shoes': 'sneakers',
  'footwear.sandals': 'sandals',
  'apparel.formal-shirts': 'dress shirt',
  'apparel.casual-shirts': 'casual shirt',
  'apparel.ethnic-wear': 'kurta',
  'apparel.kids-wear': 'kids clothes',
  'gifts.birthday': 'gift',
  'decor.idols': 'ganesha idol',
  'decor.home-decor': 'home decor',
  'accessories.watches': 'wrist watch',
  'accessories.bags': 'bag',
  'accessories.jewellery': 'jewellery',
  'beauty.skincare': 'skincare',
  'beauty.fragrance': 'perfume bottle',
  'electronics.accessories': 'electronics accessory',
  'electronics.speakers': 'speaker',
  'toys.games': 'toy',
  'books.stationery': 'stationery',
};

/** Subcategory words that are a better noun than the category noun. */
const SUBCATEGORY_NOUN: Readonly<Record<string, string>> = {
  oxford: 'oxford shoes',
  derby: 'derby shoes',
  loafer: 'loafers',
  'slip-ons': 'slip-on shoes',
  slides: 'slide sandals',
  trail: 'trail running shoes',
  sherwani: 'sherwani',
  kurta: 'kurta',
  saree: 'saree',
  lehenga: 'lehenga',
  dresses: 'girls dress',
  backpacks: 'backpack',
  handbags: 'handbag',
  earrings: 'earrings',
  pendants: 'pendant necklace',
  bracelets: 'bracelet',
  rings: 'ring jewellery',
  soundbar: 'soundbar',
  'soft-toys': 'stuffed toy',
  'board-games': 'board game',
  'building-sets': 'building blocks toy',
  notebooks: 'notebook',
  pens: 'pens',
  novels: 'book',
};

/** Categories whose product names already describe the product ("Scented Candle Trio"), so the name leads. */
const NAME_LED = new Set([
  'gifts.birthday',
  'decor.idols',
  'decor.home-decor',
  'accessories.bags',
  'accessories.jewellery',
  'beauty.skincare',
  'beauty.fragrance',
  'electronics.accessories',
  'electronics.speakers',
  'toys.games',
  'books.stationery',
  'apparel.kids-wear',
  'apparel.ethnic-wear',
  'accessories.watches',
]);

const MATERIAL_WORD: Readonly<Record<string, string>> = { metal: 'brass', 'gold-plated': 'gold' };
const USEFUL_MATERIALS = new Set(['leather', 'linen', 'silk', 'denim', 'canvas', 'wood', 'marble', 'brass', 'clay', 'ceramic', 'glass', 'silver', 'gold', 'steel', 'cotton', 'velvet', 'jute']);
const NOISE = /\b(set of|pack|trio|duo|with message|classic|premium|luxe|deluxe|smart|daily|pro|max|mini|\d+(\.\d+)?\s*(w|ml|g|cm|mm)?)\b/gi;

/** Removes the brand and noise words from a product name. */
export function genericName(product: Pick<PhotoProduct, 'name' | 'brand'>): string {
  let name = product.name;
  if (product.brand !== '' && name.toLowerCase().startsWith(product.brand.toLowerCase())) name = name.slice(product.brand.length);
  return name.replace(NOISE, ' ').replace(/[^a-z\s-]/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Extra searches that find product shots better than the plain noun. */
const EXTRA_QUERIES: Readonly<Record<string, readonly string[]>> = {
  'footwear.running-shoes': ['running shoe product', 'sneaker'],
  'footwear.formal-shoes': ['men dress shoes'],
  'footwear.casual-shoes': ['canvas sneakers'],
  'footwear.sandals': ['leather sandals'],
  'apparel.formal-shirts': ['button down shirt', 'formal shirt', 'shirt on hanger'],
  'apparel.casual-shirts': ['button down shirt', 'plaid shirt', 'shirt on hanger'],
  'apparel.ethnic-wear': ['indian kurta', 'sherwani'],
  'accessories.watches': ['wristwatch'],
};

/** Words one of which must appear in a photo's title or tags, per category (relevance filter). */
const REQUIRED: Readonly<Record<string, readonly string[]>> = {
  'footwear.running-shoes': ['shoe', 'sneaker', 'trainer'],
  'footwear.formal-shoes': ['shoe', 'oxford', 'loafer', 'brogue', 'derby'],
  'footwear.casual-shoes': ['sneaker', 'shoe', 'trainer'],
  'footwear.sandals': ['sandal', 'slipper', 'flip flop', 'flip-flop', 'slide', 'clog'],
  'apparel.formal-shirts': ['shirt'],
  'apparel.casual-shirts': ['shirt'],
};

/** Words that disqualify a photo for a category (a T-shirt is not a formal shirt). */
const EXCLUDED: Readonly<Record<string, readonly string[]>> = {
  'apparel.formal-shirts': ['t-shirt', 'tshirt', 't shirt', 'tee'],
  'apparel.casual-shirts': ['t-shirt', 'tshirt', 't shirt', 'tee'],
  'footwear.running-shoes': ['high heel', 'heels', 'stiletto'],
};

const stem = (word: string) => word.toLowerCase().replace(/(es|s)$/, '');

/** The words used to check that a photo shows the product: per category, or the head noun of the product name. */
export function relevanceWords(product: PhotoProduct): { required: string[]; excluded: string[] } {
  const required = REQUIRED[product.category];
  if (required !== undefined) return { required: [...required], excluded: [...(EXCLUDED[product.category] ?? [])] };
  const words = genericName(product).split(' ').filter((w) => w.length >= 3);
  const head = words[words.length - 1];
  const last = CATEGORY_NOUN[product.category]?.split(' ').pop();
  const noun = last === undefined || ['gift', 'decor', 'accessory', 'product', 'clothes', 'skincare', 'stationery'].includes(last) ? undefined : last;
  return { required: [head ?? noun, head === undefined ? undefined : noun].filter((w): w is string => w !== undefined).map(stem), excluded: [...(EXCLUDED[product.category] ?? [])] };
}

/** Search queries for a product, most specific first. Never contains the brand. */
export function queriesFor(product: PhotoProduct): string[] {
  const colour = product.attributes['colour'];
  const rawMaterial = product.attributes['material'];
  const material = rawMaterial === undefined ? undefined : (MATERIAL_WORD[rawMaterial] ?? rawMaterial);
  const usefulMaterial = material !== undefined && USEFUL_MATERIALS.has(material) ? material : undefined;
  const noun = (product.subcategory !== undefined ? SUBCATEGORY_NOUN[product.subcategory] : undefined) ?? CATEGORY_NOUN[product.category] ?? 'product';
  const name = genericName(product);
  const out: string[] = [];
  if (NAME_LED.has(product.category) && name !== '') {
    out.push(name);
    if (colour !== undefined) out.push(`${colour} ${name}`);
  }
  const words = [colour, usefulMaterial, noun].filter((w): w is string => w !== undefined);
  out.push(words.join(' '));
  if (colour !== undefined) out.push(`${colour} ${noun}`);
  if (usefulMaterial !== undefined) out.push(`${usefulMaterial} ${noun}`);
  out.push(noun);
  for (const extra of EXTRA_QUERIES[product.category] ?? []) out.push(colour === undefined ? extra : `${colour} ${extra}`, extra);
  const brand = product.brand.toLowerCase();
  return [...new Set(out.map((q) => q.trim()).filter((q) => q !== '' && (brand === '' || !q.includes(brand))))];
}
