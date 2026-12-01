// PROPOSED store roster for Hollow Moon Mall (status: awaiting owner approval).
// Names are fictional except plain-text real brand names used for the demo scenario. Anchor slots
// are inspired by the reference floor plans (provenance 'layout-reference'); everything else is
// 'created-demo'. Spaces name bays from layout.mjs: S2+S3 is two south bays joined, N1:1/2 is half of N1.

const LR = 'layout-reference';
const CD = 'created-demo';

/** [name, categoryGroup, space, provenance, description, keywords]. IDs follow list order: ST-{floor}-001... */
export const STORES = {
  LGF: [
    ['Voltline Digital', 'electronics', 'S2+S3', LR, 'Electronics and appliances anchor next to the west lobby.', ['electronics', 'phones', 'laptops', 'appliances', 'chargers']],
    ['Harvest Hyper Market', 'supermarket', 'S4+S5+S6', LR, 'Hypermarket anchor in the south-east for groceries and household items.', ['supermarket', 'grocery', 'hypermarket', 'household']],
    ['Glow Lab', 'beauty', 'I1', LR, 'Skincare and personal care counter.', ['skincare', 'beauty', 'moisturiser', 'sunscreen']],
    ['Lensly Eyewear', 'services', 'I2', LR, 'Eyewear, sunglasses and eye tests.', ['eyewear', 'glasses', 'sunglasses', 'eye test']],
    ['Giftwala', 'home-gifts', 'I3', CD, 'Gifts, cards and small presents.', ['gifts', 'birthday', 'cards', 'presents']],
    ['Pocket Gadgets', 'electronics', 'I4', CD, 'Phone accessories, earphones and chargers.', ['earphones', 'chargers', 'power bank', 'phone case']],
    ['Hollow Brew Cafe', 'food-beverage', 'N1:1/2', CD, 'Coffee, tea and light bites.', ['cafe', 'coffee', 'tea', 'snacks']],
    ['Burger Barn', 'food-beverage', 'N1:2/2', CD, 'Burgers and fries.', ['burger', 'fries', 'fast food']],
    ['Noodle Nest', 'food-beverage', 'N2:1/2', CD, 'Noodles and rice bowls.', ['noodles', 'rice', 'asian']],
    ['Wing Shack', 'food-beverage', 'N2:2/2', CD, 'Chicken wings and rolls.', ['wings', 'chicken', 'rolls']],
    ['Smoke & Spice Deli', 'food-beverage', 'N3', LR, 'Smoked meats, sandwiches and salads.', ['deli', 'sandwich', 'salad']],
  ],
  UGF: [
    ['Lumen Lifestyle', 'fashion', 'S1+S2', LR, 'Fashion anchor for men, women and kids.', ['fashion', 'clothing', 'family', 'apparel']],
    ['Westgate Fashion', 'fashion', 'N4+N5+N6', LR, 'Large fashion anchor in the north-east with formal and casual wear.', ['fashion', 'shirts', 'formal wear', 'apparel']],
    ['Nordic Basics', 'fashion', 'S4+S5', LR, 'Everyday basics and trend pieces.', ['basics', 'casual wear', 'apparel', 'tees']],
    ['Jewel Junction', 'accessories-jewellery', 'I5', LR, 'Silver, gold plated and diamond jewellery.', ['jewellery', 'silver', 'earrings', 'rings']],
    ['Gem & Gold', 'accessories-jewellery', 'I6', LR, 'Gold jewellery and gift pieces.', ['jewellery', 'gold', 'pendant', 'bangle']],
    ['Bloom Beauty', 'beauty', 'I7', LR, 'Make-up, fragrance and beauty gifts.', ['beauty', 'make-up', 'perfume', 'lipstick']],
    ['Skin Ritual', 'beauty', 'I8', CD, 'Skincare and body care.', ['skincare', 'serum', 'moisturiser', 'body mist']],
    ['Hollow Brew Cafe', 'food-beverage', 'N1', CD, 'Coffee, tea and pastries on the upper ground floor.', ['cafe', 'coffee', 'tea', 'pastry']],
    ['Sound Studio', 'electronics', 'N2', CD, 'Headphones, speakers and audio gear.', ['headphones', 'speakers', 'audio', 'earbuds']],
    ['Watch Works', 'accessories-jewellery', 'I1', CD, 'Analog, digital and smart watches.', ['watch', 'watches', 'smart watch']],
    ['Leather Lane', 'accessories-jewellery', 'I2', CD, 'Bags, wallets and travel accessories.', ['bags', 'wallet', 'backpack', 'leather']],
  ],
  FF: [
    ['Nike Store', 'footwear-sports', 'N1', CD, 'Running, training and lifestyle shoes.', ['nike', 'running shoes', 'sports', 'sneakers']],
    ['Adidas Store', 'footwear-sports', 'N2', CD, 'Running, training and lifestyle shoes.', ['adidas', 'running shoes', 'sports', 'sneakers']],
    ['Puma Store', 'footwear-sports', 'N3', CD, 'Sports shoes and casual footwear.', ['puma', 'running shoes', 'sports', 'sneakers']],
    ['Skechers', 'footwear-sports', 'N4', LR, 'Walking and running shoes with cushioned soles.', ['skechers', 'walking shoes', 'running shoes']],
    ['Bata', 'footwear-sports', 'N5', LR, 'Everyday, formal and sports footwear.', ['bata', 'formal shoes', 'sandals', 'running shoes']],
    ['Metro Shoes', 'footwear-sports', 'N6', LR, 'Formal shoes, sandals and party footwear.', ['metro', 'formal shoes', 'sandals', 'loafers']],
    ['Van Heusen', 'fashion', 'I1', LR, 'Formal shirts and office wear for men.', ['van heusen', 'formal shirts', 'office wear', 'menswear']],
    ['Louis Philippe', 'fashion', 'I2', LR, 'Premium formal shirts and suits.', ['louis philippe', 'formal shirts', 'suits', 'menswear']],
    ['Allen Solly', 'fashion', 'I3', LR, 'Smart formal and casual shirts.', ['allen solly', 'shirts', 'casual wear', 'menswear']],
    ['Jockey', 'fashion', 'I4', LR, 'Innerwear and loungewear.', ['jockey', 'innerwear', 'loungewear']],
    ['Zeal Value Fashion', 'fashion', 'S1+S2+S3', LR, 'Value fashion anchor with budget shirts, tees and basics.', ['value fashion', 'budget', 'shirts', 'basics']],
  ],
  SF: [
    ['Trendly Family Fashion', 'fashion', 'N1+N2', LR, 'Family fashion anchor, including Peter England shirts.', ['family fashion', 'peter england', 'shirts', 'apparel']],
    ['Hearth & Home Centre', 'home-gifts', 'S4+S5+S6', LR, 'Home anchor for decor, candles, planters and wall art.', ['home', 'decor', 'candles', 'wall art']],
    ['Ethnic Threads', 'fashion', 'N4', CD, 'Sarees and kurtis for women.', ['ethnic wear', 'saree', 'kurti', 'women']],
    ['Royal Ethnics', 'fashion', 'N5', LR, 'Kurtas and sherwanis for men.', ['ethnic wear', 'kurta', 'sherwani', 'men']],
    ['Little Wonders', 'fashion', 'I1', CD, 'Clothes for babies and children.', ['kids', 'children', 'baby', 'kidswear']],
    ['Accessory Avenue', 'accessories-jewellery', 'I2', CD, 'Everyday bags, purses and accessories.', ['accessories', 'bags', 'purse']],
    ['Decor & Divine', 'home-gifts', 'S1+S2', CD, 'Idols, gift decor and showpieces.', ['idols', 'ganesha', 'decor', 'gifts', 'showpiece']],
    ['Gift Garden', 'home-gifts', 'I3', CD, 'Gift hampers, frames and personalised presents.', ['gifts', 'birthday', 'hamper', 'decor']],
    ['Spice Terrace Restaurant', 'food-beverage', 'I7+I8', LR, 'Sit-down restaurant on the east side.', ['restaurant', 'dinner', 'lunch', 'family dining']],
    ['Page Turner Books', 'books-stationery', 'I4', CD, 'Books, notebooks and pens.', ['books', 'stationery', 'notebook', 'pens']],
  ],
  TF: [
    ['Moonlight Cinemas', 'cinema', 'S4+S5+S6', LR, 'Multiplex lobby and ticket counters on the east side.', ['cinema', 'movies', 'tickets', 'theatre']],
    ['Toy Kingdom', 'toys-entertainment', 'N4+N5+N6', LR, 'Toy anchor with games, soft toys and building sets.', ['toys', 'games', 'kids', 'gifts']],
    ['Fox Hollow Microbrewery', 'food-beverage', 'S2+S3', LR, 'Microbrewery with a bar and kitchen.', ['brewery', 'beer', 'bar', 'dinner']],
    ['Pixel Burger', 'food-beverage', 'N1:1/3', CD, 'Food court burgers.', ['food court', 'burger']],
    ['Wok This Way', 'food-beverage', 'N1:2/3', CD, 'Food court noodles and stir fry.', ['food court', 'noodles']],
    ['Dosa Deli', 'food-beverage', 'N1:3/3', CD, 'Food court South Indian snacks.', ['food court', 'dosa', 'south indian']],
    ['Pizza Parlour', 'food-beverage', 'N2:1/2', CD, 'Food court pizza.', ['food court', 'pizza']],
    ['Frozen Treats', 'food-beverage', 'N2:2/2', CD, 'Food court ice cream and shakes.', ['food court', 'ice cream', 'shakes']],
    ['Dessert Works', 'food-beverage', 'N3', CD, 'Food court cakes and waffles.', ['food court', 'dessert', 'waffles']],
    ['Game Zone Arcade', 'toys-entertainment', 'I7+I8', LR, 'Arcade games and family play area.', ['arcade', 'games', 'kids']],
  ],
};

/** [name, categoryGroup, kioskSpot, provenance, description, keywords]. IDs: KS-{floor}-01... */
export const KIOSKS = {
  LGF: [
    ['Filter Kaapi Kiosk', 'food-beverage', 'KW1', LR, 'South Indian filter coffee.', ['coffee', 'filter coffee']],
    ['Phone Fix Kiosk', 'services', 'KE1', CD, 'Screen guards and quick phone repairs.', ['phone repair', 'screen guard']],
  ],
  UGF: [
    ['Sweet Tooth Kiosk', 'food-beverage', 'KW1', LR, 'Sweets and chocolates.', ['sweets', 'chocolate']],
    ['Gift Gadgets Kiosk', 'electronics', 'KE1', CD, 'Small gadgets that make easy gifts.', ['gadgets', 'gifts']],
    ['Silver Charms Kiosk', 'accessories-jewellery', 'KE3', CD, 'Silver charms, pendants and cufflinks.', ['silver', 'charms', 'gifts']],
  ],
  FF: [
    ['Cookie Corner Kiosk', 'food-beverage', 'KW1', LR, 'Fresh cookies.', ['cookies', 'snacks']],
    ['Beardwell Grooming Kiosk', 'beauty', 'KE1', LR, 'Beard care and grooming gifts.', ['grooming', 'beard', 'gifts']],
    ['Gelato Gap Kiosk', 'food-beverage', 'KE3', LR, 'Gelato and sorbet.', ['gelato', 'ice cream']],
  ],
  SF: [
    ['Fab Gifts Kiosk', 'home-gifts', 'KW1', LR, 'Small beauty and gift boxes.', ['gifts', 'gift box', 'beauty']],
    ['Hollow Brew Express', 'food-beverage', 'KE1', CD, 'Grab-and-go coffee from the Hollow Brew team.', ['coffee', 'takeaway']],
    ['Silver Shines Kiosk', 'accessories-jewellery', 'KW3', LR, 'Silver accessories.', ['silver', 'accessories']],
  ],
  TF: [
    ['Popcorn Pop Kiosk', 'food-beverage', 'KW1', CD, 'Popcorn and soft drinks for the cinema.', ['popcorn', 'snacks']],
    ['Comic Corner Kiosk', 'books-stationery', 'KE1', CD, 'Comics, stickers and small collectibles.', ['comics', 'stickers', 'gifts']],
  ],
};
