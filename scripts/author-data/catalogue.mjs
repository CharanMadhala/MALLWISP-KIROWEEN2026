// PROPOSED taxonomy and catalogue for Hollow Moon Mall (status: awaiting owner approval).
// All prices are demonstration prices in rupees. Brand names are plain text for the demo scenario.
// Store references use the store name and floor, resolved to IDs by the author script.

export const TAXONOMY = [
  {
    id: 'footwear.running-shoes',
    subcategories: ['road', 'trail'],
    attributes: {
      gender: ['men', 'women', 'unisex'],
      colour: ['black', 'white', 'blue', 'red', 'grey', 'green'],
      material: ['mesh', 'knit', 'synthetic'],
    },
    aliases: ['running shoes', 'sports shoes', 'trainers', 'jogging shoes'],
  },
  {
    id: 'footwear.formal-shoes',
    subcategories: ['oxford', 'derby', 'loafer'],
    attributes: { gender: ['men', 'women'], colour: ['black', 'brown', 'tan'], material: ['leather', 'synthetic'] },
    aliases: ['formal shoes', 'office shoes', 'dress shoes'],
  },
  {
    id: 'footwear.casual-shoes',
    subcategories: ['sneakers', 'slip-ons'],
    attributes: {
      gender: ['men', 'women', 'unisex'],
      colour: ['black', 'white', 'blue', 'grey', 'brown'],
      material: ['canvas', 'leather', 'mesh', 'synthetic'],
    },
    aliases: ['casual shoes', 'sneakers', 'everyday shoes'],
  },
  {
    id: 'footwear.sandals',
    subcategories: ['sandals', 'slides', 'clogs'],
    attributes: { gender: ['men', 'women', 'unisex'], colour: ['black', 'brown', 'blue', 'white'], material: ['leather', 'rubber', 'synthetic'] },
    aliases: ['sandals', 'slippers', 'flip flops'],
  },
  {
    id: 'apparel.formal-shirts',
    subcategories: ['full-sleeve', 'half-sleeve'],
    attributes: {
      fit: ['slim', 'regular'],
      material: ['cotton', 'linen', 'blend'],
      occasion: ['office', 'casual', 'party'],
      colour: ['white', 'blue', 'grey', 'pink', 'black', 'green'],
    },
    aliases: ['formal shirt', 'office shirt', 'dress shirt'],
  },
  {
    id: 'apparel.casual-shirts',
    subcategories: ['full-sleeve', 'half-sleeve'],
    attributes: {
      fit: ['slim', 'regular'],
      material: ['cotton', 'linen', 'blend', 'denim'],
      occasion: ['casual', 'party'],
      colour: ['white', 'blue', 'grey', 'pink', 'black', 'green'],
    },
    aliases: ['casual shirt', 'weekend shirt', 'tee shirt'],
  },
  {
    id: 'apparel.ethnic-wear',
    subcategories: ['kurta', 'sherwani', 'saree', 'kurti'],
    attributes: { gender: ['men', 'women'], material: ['cotton', 'silk', 'linen', 'blend'], occasion: ['festive', 'wedding', 'casual'] },
    aliases: ['ethnic wear', 'traditional wear', 'kurta', 'saree'],
  },
  {
    id: 'apparel.kids-wear',
    subcategories: ['tops', 'dresses', 'sets'],
    attributes: { ageGroup: ['0-2', '3-6', '7-12'], gender: ['boys', 'girls', 'unisex'], material: ['cotton', 'blend'] },
    aliases: ['kids wear', 'children clothes', 'baby clothes'],
  },
  {
    id: 'gifts.birthday',
    subcategories: [],
    attributes: {
      recipient: ['him', 'her', 'kid'],
      giftType: ['accessories', 'home-decor', 'toys', 'beauty'],
      priceBand: ['under-500', '500-1000', '1000-2000', 'above-2000'],
    },
    aliases: ['birthday gift', 'present', 'gift idea'],
  },
  {
    id: 'decor.idols',
    subcategories: ['ganesha', 'lakshmi', 'buddha', 'other'],
    attributes: {
      material: ['metal', 'wood', 'marble', 'clay', 'resin'],
      size: ['small', 'medium', 'large'],
      style: ['traditional', 'modern', 'handmade'],
    },
    aliases: ['idol', 'statue', 'ganesha idol', 'murti'],
  },
  {
    id: 'decor.home-decor',
    subcategories: ['showpieces', 'wall-art', 'candles', 'planters'],
    attributes: { material: ['ceramic', 'glass', 'metal', 'wood', 'resin'], style: ['modern', 'traditional', 'minimal'] },
    aliases: ['home decor', 'decor', 'showpiece'],
  },
  {
    id: 'accessories.watches',
    subcategories: ['analog', 'digital', 'smart'],
    attributes: { gender: ['men', 'women', 'unisex'], material: ['steel', 'leather', 'silicone'] },
    aliases: ['watch', 'wrist watch', 'smart watch'],
  },
  {
    id: 'accessories.bags',
    subcategories: ['backpacks', 'handbags', 'wallets'],
    attributes: { gender: ['men', 'women', 'unisex'], material: ['leather', 'canvas', 'nylon'] },
    aliases: ['bag', 'backpack', 'handbag', 'wallet'],
  },
  {
    id: 'accessories.jewellery',
    subcategories: ['earrings', 'pendants', 'bracelets', 'rings'],
    attributes: { material: ['silver', 'gold-plated', 'gold', 'diamond'], gender: ['women', 'men', 'unisex'] },
    aliases: ['jewellery', 'jewelry', 'earrings', 'necklace'],
  },
  {
    id: 'beauty.skincare',
    subcategories: ['moisturiser', 'sunscreen', 'face-wash', 'serum'],
    attributes: { skinType: ['dry', 'oily', 'normal', 'all'] },
    aliases: ['skincare', 'face cream', 'sunscreen'],
  },
  {
    id: 'beauty.fragrance',
    subcategories: ['perfume', 'deodorant', 'gift-set'],
    attributes: { gender: ['men', 'women', 'unisex'] },
    aliases: ['perfume', 'fragrance', 'deodorant', 'body mist'],
  },
  {
    id: 'electronics.accessories',
    subcategories: ['earphones', 'chargers', 'cases', 'power-banks'],
    attributes: { connectivity: ['wired', 'wireless', 'none'] },
    aliases: ['phone accessories', 'earphones', 'charger', 'power bank'],
  },
  {
    id: 'electronics.speakers',
    subcategories: ['portable', 'soundbar'],
    attributes: { connectivity: ['bluetooth', 'wired'] },
    aliases: ['speaker', 'bluetooth speaker', 'soundbar'],
  },
  {
    id: 'toys.games',
    subcategories: ['soft-toys', 'board-games', 'building-sets', 'puzzles'],
    attributes: { ageGroup: ['3-6', '7-12', '13+'] },
    aliases: ['toys', 'games', 'board game', 'puzzle'],
  },
  {
    id: 'books.stationery',
    subcategories: ['notebooks', 'pens', 'novels'],
    attributes: { kind: ['fiction', 'non-fiction', 'office', 'school'] },
    aliases: ['books', 'stationery', 'notebook', 'pen'],
  },
];

const priceBand = (price) => (price < 500 ? 'under-500' : price < 1000 ? '500-1000' : price < 2000 ? '1000-2000' : 'above-2000');

/**
 * Raw catalogue rows. Each group: category, store (name and floor), brand (null = the store's own
 * name), and rows whose fields depend on the category (see the `shape` function below).
 */
const GROUPS = [
  // Running shoes: [model, subcategory, gender, colour, material, price]
  ['footwear.running-shoes', 'Nike Store', 'FF', 'Nike', [
    ['Revolution 7', 'road', 'men', 'black', 'mesh', 3495],
    ['Downshifter 13', 'road', 'women', 'white', 'mesh', 3995],
    ['Journey Run', 'road', 'men', 'blue', 'knit', 4695],
    ['Pegasus Trail', 'trail', 'unisex', 'green', 'synthetic', 5495],
  ]],
  ['footwear.running-shoes', 'Adidas Store', 'FF', 'Adidas', [
    ['Duramo SL', 'road', 'men', 'blue', 'mesh', 3299],
    ['Runfalcon 3', 'road', 'women', 'white', 'mesh', 2999],
    ['Galaxy 6', 'road', 'men', 'black', 'mesh', 3799],
    ['Ultrarun Trail', 'trail', 'unisex', 'grey', 'synthetic', 5199],
  ]],
  ['footwear.running-shoes', 'Puma Store', 'FF', 'Puma', [
    ['Softride Enzo', 'road', 'men', 'red', 'mesh', 3299],
    ['Skyrocket Lite', 'road', 'women', 'black', 'knit', 3199],
    ['Flyer Runner', 'road', 'unisex', 'white', 'mesh', 2799],
  ]],
  ['footwear.running-shoes', 'Skechers', 'FF', 'Skechers', [
    ['GO RUN Lite', 'road', 'men', 'grey', 'mesh', 3899],
    ['Arch Fit Runner', 'road', 'women', 'blue', 'knit', 4299],
    ['GO RUN Trail', 'trail', 'men', 'green', 'synthetic', 4999],
  ]],
  ['footwear.running-shoes', 'Bata', 'FF', 'Bata', [
    ['Power Runner', 'road', 'men', 'black', 'mesh', 1999],
    ['Power Flex', 'road', 'women', 'white', 'mesh', 2299],
  ]],
  // Formal shoes: [model, subcategory, gender, colour, material, price]
  ['footwear.formal-shoes', 'Metro Shoes', 'FF', 'Metro', [
    ['Oxford Classic', 'oxford', 'men', 'black', 'leather', 3499],
    ['Derby Smart', 'derby', 'men', 'brown', 'leather', 3999],
    ['Loafer Luxe', 'loafer', 'women', 'tan', 'synthetic', 2799],
  ]],
  ['footwear.formal-shoes', 'Bata', 'FF', 'Bata', [
    ['Formal Oxford', 'oxford', 'men', 'black', 'leather', 2499],
    ['Office Derby', 'derby', 'men', 'brown', 'synthetic', 1899],
    ['Heritage Loafer', 'loafer', 'men', 'tan', 'leather', 2999],
  ]],
  // Casual shoes: [model, subcategory, gender, colour, material, price]
  ['footwear.casual-shoes', 'Puma Store', 'FF', 'Puma', [
    ['Court Classic', 'sneakers', 'unisex', 'white', 'synthetic', 3499],
    ['Street Slip', 'slip-ons', 'men', 'grey', 'canvas', 2499],
  ]],
  ['footwear.casual-shoes', 'Skechers', 'FF', 'Skechers', [
    ['Summits Walk', 'sneakers', 'women', 'blue', 'mesh', 3999],
    ['Go Walk Slip', 'slip-ons', 'men', 'black', 'mesh', 3499],
  ]],
  ['footwear.casual-shoes', 'Adidas Store', 'FF', 'Adidas', [
    ['Court Base', 'sneakers', 'men', 'white', 'leather', 4499],
    ['Daily Canvas', 'sneakers', 'unisex', 'blue', 'canvas', 2799],
  ]],
  // Sandals: [model, subcategory, gender, colour, material, price]
  ['footwear.sandals', 'Metro Shoes', 'FF', 'Metro', [
    ['Strap Sandal', 'sandals', 'women', 'brown', 'leather', 1999],
    ['Comfort Slide', 'slides', 'men', 'black', 'rubber', 1299],
  ]],
  ['footwear.sandals', 'Bata', 'FF', 'Bata', [
    ['Sunday Sandal', 'sandals', 'men', 'brown', 'leather', 1499],
    ['Foam Clog', 'clogs', 'unisex', 'blue', 'rubber', 999],
  ]],
  // Formal and casual shirts: [model, subcategory, fit, material, occasion, colour, price]
  ['apparel.formal-shirts', 'Van Heusen', 'FF', 'Van Heusen', [
    ['Pinpoint Oxford Shirt', 'full-sleeve', 'slim', 'cotton', 'office', 'white', 1799],
    ['Regular Poplin Shirt', 'full-sleeve', 'regular', 'cotton', 'office', 'blue', 1499],
    ['Linen Blend Shirt', 'full-sleeve', 'slim', 'blend', 'office', 'grey', 1999],
    ['Short Sleeve Office Shirt', 'half-sleeve', 'regular', 'cotton', 'office', 'pink', 1299],
    ['Pure Linen Shirt', 'full-sleeve', 'regular', 'linen', 'casual', 'green', 2499],
    ['Party Satin Shirt', 'full-sleeve', 'slim', 'blend', 'party', 'black', 2199],
  ]],
  ['apparel.formal-shirts', 'Louis Philippe', 'FF', 'Louis Philippe', [
    ['Executive Twill Shirt', 'full-sleeve', 'slim', 'cotton', 'office', 'white', 2299],
    ['Classic Fit Shirt', 'full-sleeve', 'regular', 'cotton', 'office', 'blue', 1999],
    ['Stripe Blend Shirt', 'full-sleeve', 'slim', 'blend', 'office', 'grey', 2199],
    ['Linen Day Shirt', 'full-sleeve', 'regular', 'linen', 'casual', 'white', 2899],
    ['Half Sleeve Formal', 'half-sleeve', 'regular', 'cotton', 'office', 'blue', 1699],
  ]],
  ['apparel.formal-shirts', 'Allen Solly', 'FF', 'Allen Solly', [
    ['Weekday Shirt', 'full-sleeve', 'slim', 'cotton', 'office', 'blue', 1399],
    ['Smart Check Shirt', 'full-sleeve', 'regular', 'blend', 'office', 'grey', 1599],
    ['Friday Linen Shirt', 'full-sleeve', 'slim', 'linen', 'casual', 'pink', 1899],
    ['Half Sleeve Office Shirt', 'half-sleeve', 'slim', 'cotton', 'office', 'white', 1199],
    ['Evening Party Shirt', 'full-sleeve', 'slim', 'blend', 'party', 'black', 1799],
  ]],
  ['apparel.formal-shirts', 'Trendly Family Fashion', 'SF', 'Peter England', [
    ['Essential Formal Shirt', 'full-sleeve', 'regular', 'cotton', 'office', 'white', 999],
    ['Slim Office Shirt', 'full-sleeve', 'slim', 'cotton', 'office', 'blue', 1099],
    ['Blend Stripe Shirt', 'full-sleeve', 'regular', 'blend', 'office', 'grey', 1199],
    ['Half Sleeve Basic', 'half-sleeve', 'regular', 'cotton', 'office', 'pink', 799],
  ]],
  ['apparel.formal-shirts', 'Westgate Fashion', 'UGF', 'Arrow', [
    ['Executive Poplin', 'full-sleeve', 'slim', 'cotton', 'office', 'white', 2099],
    ['Blend Business Shirt', 'full-sleeve', 'regular', 'blend', 'office', 'blue', 1799],
    ['Linen Weekend Shirt', 'full-sleeve', 'regular', 'linen', 'casual', 'green', 2599],
  ]],
  ['apparel.formal-shirts', 'Zeal Value Fashion', 'FF', 'Zeal Basics', [
    ['Value Office Shirt', 'full-sleeve', 'regular', 'cotton', 'office', 'blue', 699],
    ['Value Blend Shirt', 'full-sleeve', 'slim', 'blend', 'office', 'grey', 799],
    ['Value Half Sleeve', 'half-sleeve', 'regular', 'cotton', 'casual', 'white', 599],
  ]],
  ['apparel.casual-shirts', 'Allen Solly', 'FF', 'Allen Solly', [
    ['Weekend Check', 'full-sleeve', 'regular', 'cotton', 'casual', 'blue', 1499],
    ['Resort Print Half', 'half-sleeve', 'regular', 'blend', 'casual', 'green', 1299],
  ]],
  ['apparel.casual-shirts', 'Van Heusen', 'FF', 'Van Heusen', [
    ['Denim Shirt', 'full-sleeve', 'slim', 'denim', 'casual', 'blue', 1999],
    ['Camp Collar Linen', 'half-sleeve', 'regular', 'linen', 'casual', 'white', 2199],
  ]],
  ['apparel.casual-shirts', 'Zeal Value Fashion', 'FF', 'Zeal Basics', [
    ['Everyday Tee Shirt', 'half-sleeve', 'regular', 'cotton', 'casual', 'black', 499],
    ['Overshirt', 'full-sleeve', 'regular', 'denim', 'casual', 'grey', 899],
  ]],
  ['apparel.casual-shirts', 'Nordic Basics', 'UGF', 'Nordic Basics', [
    ['Oxford Casual', 'full-sleeve', 'regular', 'cotton', 'casual', 'white', 1299],
    ['Linen Summer Shirt', 'half-sleeve', 'slim', 'linen', 'casual', 'blue', 1599],
  ]],
  // Ethnic wear: [model, subcategory, gender, material, occasion, price]
  ['apparel.ethnic-wear', 'Royal Ethnics', 'SF', 'Royal Ethnics', [
    ['Festive Silk Kurta', 'kurta', 'men', 'silk', 'festive', 2999],
    ['Cotton Daily Kurta', 'kurta', 'men', 'cotton', 'casual', 1299],
    ['Wedding Sherwani', 'sherwani', 'men', 'silk', 'wedding', 8999],
    ['Linen Kurta Set', 'kurta', 'men', 'linen', 'festive', 2499],
    ['Blend Nehru Kurta', 'kurta', 'men', 'blend', 'casual', 1799],
  ]],
  ['apparel.ethnic-wear', 'Ethnic Threads', 'SF', 'Ethnic Threads', [
    ['Silk Saree', 'saree', 'women', 'silk', 'wedding', 5999],
    ['Cotton Kurti', 'kurti', 'women', 'cotton', 'casual', 899],
    ['Festive Anarkali Kurti', 'kurti', 'women', 'blend', 'festive', 2199],
    ['Handloom Cotton Saree', 'saree', 'women', 'cotton', 'festive', 2499],
    ['Linen Kurti', 'kurti', 'women', 'linen', 'casual', 1199],
  ]],
  // Kids wear: [model, subcategory, ageGroup, gender, material, price]
  ['apparel.kids-wear', 'Little Wonders', 'SF', 'Little Wonders', [
    ['Cotton Tee', 'tops', '3-6', 'boys', 'cotton', 499],
    ['Party Dress', 'dresses', '3-6', 'girls', 'blend', 1299],
    ['Baby Romper Set', 'sets', '0-2', 'unisex', 'cotton', 799],
    ['Printed Top', 'tops', '7-12', 'girls', 'cotton', 599],
    ['Jogger Set', 'sets', '7-12', 'boys', 'blend', 1199],
    ['Twirl Dress', 'dresses', '7-12', 'girls', 'blend', 1499],
    ['Onesie Pack', 'sets', '0-2', 'unisex', 'cotton', 699],
    ['Graphic Tee', 'tops', '7-12', 'boys', 'cotton', 549],
  ]],
  // Birthday gifts: [model, recipient, giftType, price]
  ['gifts.birthday', 'Giftwala', 'LGF', 'Giftwala', [
    ['Photo Frame Set', 'her', 'home-decor', 799],
    ['Scented Candle Trio', 'her', 'home-decor', 649],
    ['Coffee Mug With Message', 'him', 'home-decor', 399],
    ['Mini Succulent Planter', 'her', 'home-decor', 449],
    ['Handmade Card Combo', 'her', 'home-decor', 299],
    ['Desk Organiser', 'him', 'accessories', 899],
  ]],
  ['gifts.birthday', 'Gift Garden', 'SF', 'Gift Garden', [
    ['Crystal Showpiece', 'her', 'home-decor', 1499],
    ['Wooden Photo Lamp', 'him', 'home-decor', 1299],
    ['Birthday Hamper Basket', 'her', 'accessories', 1899],
    ['Personalised Keychain', 'him', 'accessories', 349],
    ['Tea Light Set', 'her', 'home-decor', 549],
    ['Mini Zen Garden', 'him', 'home-decor', 999],
    ['Brass Table Clock', 'him', 'home-decor', 2499],
  ]],
  ['gifts.birthday', 'Gift Gadgets Kiosk', 'UGF', 'Gift Gadgets', [
    ['Bluetooth Selfie Stick', 'him', 'accessories', 799],
    ['Mini LED Night Lamp', 'kid', 'home-decor', 599],
    ['Phone Stand', 'him', 'accessories', 349],
    ['Wireless Charging Pad', 'her', 'accessories', 1499],
  ]],
  ['gifts.birthday', 'Silver Charms Kiosk', 'UGF', 'Silver Charms', [
    ['Silver Charm Bracelet', 'her', 'accessories', 1799],
    ['Initial Pendant', 'her', 'accessories', 1299],
    ['Silver Cufflinks', 'him', 'accessories', 1699],
    ['Anklet Pair', 'her', 'accessories', 999],
  ]],
  ['gifts.birthday', 'Fab Gifts Kiosk', 'SF', 'Fab Gifts', [
    ['Scented Soap Gift Box', 'her', 'beauty', 699],
    ['Lip Balm Trio', 'her', 'beauty', 449],
    ['Mini Perfume Set', 'him', 'beauty', 1199],
    ['Bath Salt Jar', 'her', 'beauty', 799],
  ]],
  ['gifts.birthday', 'Toy Kingdom', 'TF', 'Toy Kingdom', [
    ['Plush Teddy Medium', 'kid', 'toys', 899],
    ['Building Blocks 200 Pieces', 'kid', 'toys', 1299],
    ['Remote Control Car', 'kid', 'toys', 1799],
    ['Board Game Family Pack', 'kid', 'toys', 1499],
    ['Puzzle 500 Pieces', 'him', 'toys', 699],
  ]],
  ['gifts.birthday', 'Bloom Beauty', 'UGF', 'Bloom Beauty', [
    ['Lip Colour Duo', 'her', 'beauty', 899],
    ['Face Mask Set', 'her', 'beauty', 749],
    ['Nail Polish Collection', 'her', 'beauty', 999],
    ['Beauty Mini Kit', 'her', 'beauty', 1999],
  ]],
  ['gifts.birthday', 'Beardwell Grooming Kiosk', 'FF', 'Beardwell', [
    ['Beard Oil And Comb', 'him', 'beauty', 699],
    ['Grooming Gift Set', 'him', 'beauty', 1599],
    ['Shaving Kit Mini', 'him', 'beauty', 1199],
  ]],
  ['gifts.birthday', 'Pocket Gadgets', 'LGF', 'Pocket Gadgets', [
    ['True Wireless Earbuds Gift Pack', 'him', 'accessories', 1799],
    ['Power Bank Gift Pack', 'him', 'accessories', 1499],
    ['Smart Band Gift Box', 'her', 'accessories', 1999],
  ]],
  ['gifts.birthday', 'Comic Corner Kiosk', 'TF', 'Comic Corner', [
    ['Comic Book Box Set', 'kid', 'toys', 999],
    ['Superhero Figure', 'kid', 'toys', 549],
    ['Sticker Album', 'kid', 'toys', 299],
  ]],
  // Idols: [model, subcategory, material, size, style, price]
  ['decor.idols', 'Decor & Divine', 'SF', 'Decor & Divine', [
    ['Brass Ganesha', 'ganesha', 'metal', 'medium', 'traditional', 2999],
    ['Wooden Ganesha', 'ganesha', 'wood', 'medium', 'handmade', 1799],
    ['Marble Ganesha', 'ganesha', 'marble', 'large', 'traditional', 5499],
    ['Clay Ganesha Handmade', 'ganesha', 'clay', 'small', 'handmade', 599],
    ['Resin Ganesha Modern', 'ganesha', 'resin', 'small', 'modern', 899],
    ['Brass Lakshmi', 'lakshmi', 'metal', 'small', 'traditional', 2499],
    ['Marble Lakshmi', 'lakshmi', 'marble', 'medium', 'traditional', 3999],
    ['Resin Buddha Modern', 'buddha', 'resin', 'medium', 'modern', 1299],
    ['Wooden Buddha', 'buddha', 'wood', 'large', 'handmade', 3499],
    ['Metal Nataraja', 'other', 'metal', 'medium', 'traditional', 3299],
  ]],
  // Home decor: [model, subcategory, material, style, price]
  ['decor.home-decor', 'Decor & Divine', 'SF', 'Decor & Divine', [
    ['Ceramic Vase', 'showpieces', 'ceramic', 'modern', 1199],
    ['Brass Wall Art', 'wall-art', 'metal', 'traditional', 2499],
    ['Glass Candle Holder Set', 'candles', 'glass', 'minimal', 799],
    ['Wooden Planter', 'planters', 'wood', 'minimal', 999],
  ]],
  ['decor.home-decor', 'Hearth & Home Centre', 'SF', 'Hearth & Home', [
    ['Resin Showpiece', 'showpieces', 'resin', 'modern', 899],
    ['Canvas Wall Art', 'wall-art', 'wood', 'modern', 1799],
    ['Scented Candle Jar', 'candles', 'glass', 'minimal', 549],
    ['Ceramic Planter Set', 'planters', 'ceramic', 'minimal', 1299],
    ['Metal Wall Clock', 'wall-art', 'metal', 'modern', 1999],
    ['Glass Vase', 'showpieces', 'glass', 'traditional', 1099],
  ]],
  // Watches: [model, subcategory, gender, material, price]
  ['accessories.watches', 'Watch Works', 'UGF', 'Chrono & Co.', [
    ['Classic Analog', 'analog', 'men', 'leather', 2499],
    ['Steel Chronograph', 'analog', 'men', 'steel', 3999],
    ['Slim Dress Watch', 'analog', 'women', 'steel', 3299],
    ['Sport Digital', 'digital', 'unisex', 'silicone', 1499],
    ['Smart Fit Watch', 'smart', 'unisex', 'silicone', 4499],
    ['Leather Strap Watch', 'analog', 'women', 'leather', 2799],
  ]],
  // Bags: [model, subcategory, gender, material, price]
  ['accessories.bags', 'Leather Lane', 'UGF', 'Leather Lane', [
    ['Laptop Backpack', 'backpacks', 'unisex', 'nylon', 1899],
    ['Canvas Daypack', 'backpacks', 'unisex', 'canvas', 1299],
    ['Leather Tote', 'handbags', 'women', 'leather', 3499],
    ['Sling Handbag', 'handbags', 'women', 'canvas', 1599],
    ['Bifold Wallet', 'wallets', 'men', 'leather', 999],
    ['Card Holder', 'wallets', 'unisex', 'leather', 599],
    ['Travel Backpack', 'backpacks', 'men', 'nylon', 2499],
    ['Clutch', 'handbags', 'women', 'leather', 1799],
  ]],
  ['accessories.bags', 'Accessory Avenue', 'SF', 'Accessory Avenue', [
    ['Everyday Sling', 'handbags', 'women', 'canvas', 899],
    ['Mini Backpack', 'backpacks', 'women', 'nylon', 1099],
    ['Coin Purse', 'wallets', 'women', 'leather', 399],
  ]],
  // Jewellery: [model, subcategory, material, gender, price]
  ['accessories.jewellery', 'Jewel Junction', 'UGF', 'Jewel Junction', [
    ['Silver Hoop Earrings', 'earrings', 'silver', 'women', 1499],
    ['Gold Plated Studs', 'earrings', 'gold-plated', 'women', 899],
    ['Heart Pendant', 'pendants', 'silver', 'women', 1799],
    ['Diamond Solitaire Ring', 'rings', 'diamond', 'women', 24999],
    ['Mens Silver Bracelet', 'bracelets', 'silver', 'men', 2499],
  ]],
  ['accessories.jewellery', 'Gem & Gold', 'UGF', 'Gem & Gold', [
    ['Gold Chain Pendant', 'pendants', 'gold', 'unisex', 15999],
    ['Gold Plated Bangle', 'bracelets', 'gold-plated', 'women', 1999],
    ['Silver Ring Band', 'rings', 'silver', 'unisex', 1299],
    ['Pearl Drop Earrings', 'earrings', 'gold-plated', 'women', 1599],
    ['Gold Stud Earrings', 'earrings', 'gold', 'women', 8999],
  ]],
  // Skincare: [model, subcategory, skinType, price]
  ['beauty.skincare', 'Glow Lab', 'LGF', 'Glow Lab', [
    ['Daily Moisturiser', 'moisturiser', 'dry', 649],
    ['SPF 50 Sunscreen', 'sunscreen', 'all', 599],
    ['Foaming Face Wash', 'face-wash', 'oily', 349],
    ['Vitamin C Serum', 'serum', 'normal', 899],
  ]],
  ['beauty.skincare', 'Skin Ritual', 'UGF', 'Skin Ritual', [
    ['Night Cream', 'moisturiser', 'dry', 1199],
    ['Gel Moisturiser', 'moisturiser', 'oily', 799],
    ['Mineral Sunscreen', 'sunscreen', 'all', 749],
    ['Hydrating Serum', 'serum', 'all', 1299],
  ]],
  // Fragrance: [model, subcategory, gender, price]
  ['beauty.fragrance', 'Bloom Beauty', 'UGF', 'Bloom Beauty', [
    ['Floral Eau de Parfum', 'perfume', 'women', 2499],
    ['Woody Eau de Toilette', 'perfume', 'men', 1999],
    ['Fresh Citrus Deodorant', 'deodorant', 'unisex', 349],
    ['Perfume Gift Set', 'gift-set', 'women', 2999],
  ]],
  ['beauty.fragrance', 'Skin Ritual', 'UGF', 'Skin Ritual', [
    ['Musk Body Mist', 'deodorant', 'unisex', 599],
    ['Mini Perfume Trio', 'gift-set', 'unisex', 1499],
  ]],
  // Electronics accessories: [model, subcategory, connectivity, price]
  ['electronics.accessories', 'Pocket Gadgets', 'LGF', 'Pocket Gadgets', [
    ['Wired Earphones', 'earphones', 'wired', 499],
    ['True Wireless Earbuds', 'earphones', 'wireless', 1799],
    ['Fast Charger 30 W', 'chargers', 'wired', 899],
    ['Phone Case', 'cases', 'none', 399],
    ['Power Bank 10000 mAh', 'power-banks', 'none', 1299],
    ['Wireless Charger', 'chargers', 'wireless', 1499],
  ]],
  ['electronics.accessories', 'Voltline Digital', 'LGF', 'Voltline', [
    ['Laptop Charger Universal', 'chargers', 'wired', 1599],
    ['Gaming Headset', 'earphones', 'wired', 2999],
    ['Noise Cancelling Earbuds', 'earphones', 'wireless', 4999],
  ]],
  ['electronics.accessories', 'Sound Studio', 'UGF', 'Sound Studio', [
    ['Studio Earphones', 'earphones', 'wired', 1299],
    ['Neckband Wireless', 'earphones', 'wireless', 1499],
    ['Premium Earbuds', 'earphones', 'wireless', 6999],
  ]],
  // Speakers: [model, subcategory, connectivity, price]
  ['electronics.speakers', 'Sound Studio', 'UGF', 'Sound Studio', [
    ['Portable Bluetooth Speaker', 'portable', 'bluetooth', 2499],
    ['Mini Party Speaker', 'portable', 'bluetooth', 1799],
    ['Soundbar 2.1', 'soundbar', 'wired', 7999],
  ]],
  ['electronics.speakers', 'Voltline Digital', 'LGF', 'Voltline', [
    ['Home Soundbar 5.1', 'soundbar', 'wired', 14999],
    ['Waterproof Speaker', 'portable', 'bluetooth', 3499],
  ]],
  // Toys: [model, subcategory, ageGroup, price]
  ['toys.games', 'Toy Kingdom', 'TF', 'Toy Kingdom', [
    ['Plush Elephant', 'soft-toys', '3-6', 799],
    ['Chess Set', 'board-games', '7-12', 999],
    ['Building Set Castle', 'building-sets', '7-12', 2499],
    ['Jigsaw 1000 Pieces', 'puzzles', '13+', 899],
    ['Toddler Blocks', 'building-sets', '3-6', 1199],
    ['Family Trivia Game', 'board-games', '13+', 1399],
    ['Puppy Soft Toy', 'soft-toys', '3-6', 649],
    ['Space Puzzle', 'puzzles', '7-12', 549],
  ]],
  // Books and stationery: [model, subcategory, kind, price]
  ['books.stationery', 'Page Turner Books', 'SF', 'Page Turner', [
    ['Hardbound Notebook', 'notebooks', 'school', 299],
    ['Gel Pen Pack', 'pens', 'office', 199],
    ['Bestselling Novel', 'novels', 'fiction', 399],
    ['History Of Cities', 'novels', 'non-fiction', 599],
    ['Spiral Planner', 'notebooks', 'office', 449],
    ['Fountain Pen', 'pens', 'office', 899],
  ]],
];

/** Row field names per category, after `model` and `subcategory`; the price is always last. */
const SHAPE = {
  'footwear.running-shoes': ['gender', 'colour', 'material'],
  'footwear.formal-shoes': ['gender', 'colour', 'material'],
  'footwear.casual-shoes': ['gender', 'colour', 'material'],
  'footwear.sandals': ['gender', 'colour', 'material'],
  'apparel.formal-shirts': ['fit', 'material', 'occasion', 'colour'],
  'apparel.casual-shirts': ['fit', 'material', 'occasion', 'colour'],
  'apparel.ethnic-wear': ['gender', 'material', 'occasion'],
  'apparel.kids-wear': ['ageGroup', 'gender', 'material'],
  'gifts.birthday': ['recipient', 'giftType'], // no subcategory column, see below
  'decor.idols': ['material', 'size', 'style'],
  'decor.home-decor': ['material', 'style'],
  'accessories.watches': ['gender', 'material'],
  'accessories.bags': ['gender', 'material'],
  'accessories.jewellery': ['material', 'gender'],
  'beauty.skincare': ['skinType'],
  'beauty.fragrance': ['gender'],
  'electronics.accessories': ['connectivity'],
  'electronics.speakers': ['connectivity'],
  'toys.games': ['ageGroup'],
  'books.stationery': ['kind'],
};

/** Illustration reference per category: a placeholder name, never a real product photo. */
const illustration = (category) => `illustrations/${category.replace('.', '-')}`;

/**
 * Builds product records. `storeId(name, floor)` must return the store ID or throw.
 * Product IDs are sequential per category code, in the order of GROUPS.
 */
export function buildProducts(storeId, codes) {
  const counters = {};
  const products = [];
  for (const [category, storeName, floor, brand, rows] of GROUPS) {
    const code = codes[category];
    if (code === undefined) throw new Error(`No product code for ${category}`);
    const shape = SHAPE[category];
    const hasSubcategory = category !== 'gifts.birthday';
    for (const row of rows) {
      const [model, ...rest] = row;
      const price = rest.pop();
      const subcategory = hasSubcategory ? rest.shift() : undefined;
      const attributes = {};
      shape.forEach((key, i) => {
        attributes[key] = rest[i];
      });
      if (category === 'gifts.birthday') attributes.priceBand = priceBand(price);
      counters[code] = (counters[code] ?? 0) + 1;
      const record = {
        id: `PR-${code}-${String(counters[code]).padStart(4, '0')}`,
        name: brand === model ? model : `${brand} ${model}`,
        brand,
        model,
        category,
      };
      if (subcategory !== undefined) record.subcategory = subcategory;
      Object.assign(record, {
        attributes,
        priceInr: price,
        storeId: storeId(storeName, floor),
        floor,
        illustration: illustration(category),
        keywords: [...new Set([brand.toLowerCase(), model.toLowerCase(), ...(subcategory ? [subcategory] : []), ...Object.values(attributes)])],
        provenance: 'created-demo',
      });
      products.push(record);
    }
  }
  return products;
}
