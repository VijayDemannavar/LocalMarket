import { Product } from '../types/marketplace';
import { VENDORS } from './vendors';
import { makeProductGallery } from './visuals';

type RawProduct = Omit<Product, 'imageUrl' | 'images' | 'slug' | 'brand' | 'createdAt' | 'popularityScore'> & {
  brand?: string;
};

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const RAW_PRODUCTS: RawProduct[] = [
  // v-01 GreenBasket Organics
  { id: 'p-001', vendorId: 'v-01', brand: 'GreenBasket', name: 'Cold-Pressed Groundnut Oil (1L)', priceInr: 340, compareAtPriceInr: 390, description: 'Wood-pressed unrefined groundnut oil rich in natural aroma and nutrients.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 42, rating: 4.9, reviewCount: 84, isTrending: true },
  { id: 'p-002', vendorId: 'v-01', brand: 'GreenBasket', name: 'Organic Foxtail Millet (1kg)', priceInr: 165, compareAtPriceInr: 195, description: 'Unpolished, gluten-free foxtail millet harvested from rain-fed farms.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 60, rating: 4.7, reviewCount: 49 },
  { id: 'p-003', vendorId: 'v-01', brand: 'GreenBasket', name: 'Farm Fresh Weekly Veggie Box', priceInr: 499, compareAtPriceInr: 580, description: 'Assorted 5 kg seasonal organic greens, tomatoes, and root vegetables.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 18, rating: 4.8, reviewCount: 63 },

  // v-02 Kaveri Kirana & Spices
  { id: 'p-004', vendorId: 'v-02', brand: 'Kaveri Spices', name: 'Malnad Black Peppercorns (250g)', priceInr: 260, compareAtPriceInr: 310, description: 'Bold, sun-dried Wayanad-style black pepper with high piperine aroma.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 55, rating: 4.8, reviewCount: 41 },
  { id: 'p-005', vendorId: 'v-02', brand: 'Kaveri Grains', name: 'Aged Dehraduni Basmati Rice (5kg)', priceInr: 720, compareAtPriceInr: 820, description: 'Two-year aged extra-long grain basmati rice for biryanis and pulao.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 24, rating: 4.7, reviewCount: 52 },
  { id: 'p-006', vendorId: 'v-02', brand: 'Kaveri Mills', name: 'Stone-Ground Khapli Wheat Atta (5kg)', priceInr: 440, description: 'Low-GI emmer wheat flour milled fresh in small batches.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 30, rating: 4.6, reviewCount: 28 },

  // v-03 Deccan Harvest Co-op
  { id: 'p-007', vendorId: 'v-03', brand: 'Deccan Harvest', name: 'Unpolished Toor Dal (1kg)', priceInr: 185, compareAtPriceInr: 215, description: 'Farm-direct pigeon peas with zero artificial oil or marble polish.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 70, rating: 4.6, reviewCount: 37 },
  { id: 'p-008', vendorId: 'v-03', brand: 'Deccan Harvest', name: 'Natural Sugarcane Jaggery Powder (1kg)', priceInr: 145, description: 'Chemical-free golden jaggery powder for tea, desserts, and daily cooking.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: true, stockCount: 48, rating: 4.7, reviewCount: 44 },
  { id: 'p-009', vendorId: 'v-03', brand: 'Deccan Harvest', name: 'Telangana Sona Masoori Rice (5kg)', priceInr: 460, description: 'Lightweight, aromatic daily-use rice from cooperative farmers.', categorySlug: 'groceries', categoryName: 'Fresh Produce & Groceries', inStock: false, stockCount: 0, rating: 4.5, reviewCount: 19 },

  // v-04 Bombay Crust Bakery
  { id: 'p-010', vendorId: 'v-04', brand: 'Bombay Crust', name: 'Country Multigrain Sourdough Loaf', priceInr: 290, compareAtPriceInr: 330, description: '36-hour naturally fermented sourdough with flax, sunflower, and pumpkin seeds.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 22, rating: 4.9, reviewCount: 118, isTrending: true },
  { id: 'p-011', vendorId: 'v-04', brand: 'Bombay Crust', name: 'French Butter Croissants (Pack of 4)', priceInr: 380, description: 'Flaky, laminated pastry baked fresh every morning with cultured butter.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 16, rating: 4.8, reviewCount: 92 },
  { id: 'p-012', vendorId: 'v-04', brand: 'Bombay Crust', name: 'Roasted Almond & Orange Tea Cake', priceInr: 450, compareAtPriceInr: 520, description: 'Moist citrus-infused pound cake topped with toasted California almonds.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 14, rating: 4.9, reviewCount: 64 },

  // v-05 Bikaner Heritage Mithai
  { id: 'p-013', vendorId: 'v-05', brand: 'Bikaner Heritage', name: 'Pure Desi Ghee Kaju Katli (500g)', priceInr: 620, compareAtPriceInr: 690, description: 'Silky cashew fudge topped with edible silver varq in a gift box.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 35, rating: 4.9, reviewCount: 105 },
  { id: 'p-014', vendorId: 'v-05', brand: 'Bikaner Heritage', name: 'Kesar Motichoor Laddoo (500g)', priceInr: 420, description: 'Fine boondi pearls soaked in saffron syrup and pure cow ghee.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 29, rating: 4.8, reviewCount: 73 },
  { id: 'p-015', vendorId: 'v-05', brand: 'Bikaner Heritage', name: 'Bikaneri Bhujia & Dry Fruit Mix (400g)', priceInr: 230, description: 'Crispy moth-bean sev tossed with roasted cashews and raisins.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 64, rating: 4.7, reviewCount: 51 },

  // v-06 Cocoa & Cardamom Patisserie
  { id: 'p-016', vendorId: 'v-06', brand: 'Cocoa & Cardamom', name: 'Eggless Dark Chocolate Fudge Brownies (6 pcs)', priceInr: 480, compareAtPriceInr: 550, description: '70% Belgian dark chocolate crinkle-top brownies baked to order.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 20, rating: 4.8, reviewCount: 67 },
  { id: 'p-017', vendorId: 'v-06', brand: 'Cocoa & Cardamom', name: 'Filter Coffee & Cardamom Truffles (12 pcs)', priceInr: 540, description: 'Hand-rolled ganache truffles infused with Chikmagalur espresso.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 15, rating: 4.7, reviewCount: 43 },
  { id: 'p-018', vendorId: 'v-06', brand: 'Cocoa & Cardamom', name: 'Pistachio Rose Shortbread Cookies (250g)', priceInr: 320, description: 'Melt-in-mouth butter cookies speckled with Iranian pistachios.', categorySlug: 'bakery-sweets', categoryName: 'Bakery & Sweets', inStock: true, stockCount: 28, rating: 4.6, reviewCount: 31 },

  // v-07 Jaipur Looms Studio
  { id: 'p-019', vendorId: 'v-07', brand: 'Jaipur Looms', name: 'Sanganeri Block-Print Cotton Kurta', priceInr: 1299, compareAtPriceInr: 1699, description: '100% breathable cambric cotton kurta featuring traditional floral block prints.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 34, rating: 4.8, reviewCount: 89, isTrending: true },
  { id: 'p-020', vendorId: 'v-07', brand: 'Jaipur Looms', name: 'Indigo Dabu Handloom Dupatta', priceInr: 799, compareAtPriceInr: 999, description: 'Mud-resist dyed indigo cotton dupatta with hand-knotted tassels.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 26, rating: 4.7, reviewCount: 54 },
  { id: 'p-021', vendorId: 'v-07', brand: 'Jaipur Looms', name: 'Jaipuri Quilted Cotton Nehru Jacket', priceInr: 1850, description: 'Reversible hand-printed cotton waistcoat with mandarin collar.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 12, rating: 4.9, reviewCount: 47 },

  // v-08 Kochi Cotton Collective
  { id: 'p-022', vendorId: 'v-08', brand: 'Kochi Cotton', name: 'Kerala Kasavu Handloom Cotton Shirt', priceInr: 1150, compareAtPriceInr: 1399, description: 'Crisp off-white handwoven cotton shirt with subtle gold zari pocket detail.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 25, rating: 4.7, reviewCount: 46 },
  { id: 'p-023', vendorId: 'v-08', brand: 'Kochi Cotton', name: 'Coastal Breeze Pure Linen Trousers', priceInr: 1599, description: 'Relaxed-fit European flax linen trousers tailored for humid weather.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 19, rating: 4.6, reviewCount: 38 },
  { id: 'p-024', vendorId: 'v-08', brand: 'Kochi Cotton', name: 'Handwoven Mull Cotton Summer Stole', priceInr: 550, description: 'Featherlight organic cotton stole in ocean-blue stripes.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 40, rating: 4.5, reviewCount: 29 },

  // v-09 Lucknowi Chikankari House
  { id: 'p-025', vendorId: 'v-09', brand: 'Awadh Chikan', name: 'Pastel Blue Georgette Chikankari Kurti', priceInr: 1799, compareAtPriceInr: 2299, description: 'Intricate shadow-work & bakhiya hand embroidery with matching inner slip.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 21, rating: 4.9, reviewCount: 112 },
  { id: 'p-026', vendorId: 'v-09', brand: 'Awadh Chikan', name: 'Ivory Modal Cotton Chikankari Palazzo Set', priceInr: 2499, description: 'Two-piece breathable modal set crafted by third-generation Lucknow artisans.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 14, rating: 4.9, reviewCount: 84 },
  { id: 'p-027', vendorId: 'v-09', brand: 'Awadh Chikan', name: 'Hand-Embroidered Cotton Men’s Kurta', priceInr: 1499, description: 'Classic white cotton kurta with subtle tonal chikankari placket.', categorySlug: 'fashion-apparel', categoryName: 'Fashion & Apparel', inStock: true, stockCount: 27, rating: 4.8, reviewCount: 61 },

  // v-10 Nehru Place Tech Hub
  { id: 'p-028', vendorId: 'v-10', brand: 'TechCore', name: '65W GaN Dual-Port USB-C Fast Charger', priceInr: 1899, compareAtPriceInr: 2499, description: 'Compact Gallium Nitride charger supporting PD 3.0 for laptops and phones.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 45, rating: 4.7, reviewCount: 134, isTrending: true },
  { id: 'p-029', vendorId: 'v-10', brand: 'TechCore', name: 'Aluminum Foldable Ergonomic Laptop Stand', priceInr: 899, compareAtPriceInr: 1299, description: '6-angle adjustable ventilated alloy stand for 11"–16" laptops.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 62, rating: 4.6, reviewCount: 98 },
  { id: 'p-030', vendorId: 'v-10', brand: 'TechCore', name: '7-in-1 USB-C 4K HDMI & SD Card Hub', priceInr: 1499, description: 'Plug-and-play aluminum hub with 100W PD pass-through and USB 3.0 ports.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 33, rating: 4.5, reviewCount: 57 },

  // v-11 VoltEdge Audio & Gadgets
  { id: 'p-031', vendorId: 'v-11', brand: 'VoltEdge', name: 'VoltEdge ANC Wireless Earbuds', priceInr: 2199, compareAtPriceInr: 2999, description: '35dB active noise cancellation, 40-hour battery, and IPX5 sweat resistance.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 38, rating: 4.6, reviewCount: 82 },
  { id: 'p-032', vendorId: 'v-11', brand: 'VoltEdge', name: '20000mAh 22.5W Pocket Power Bank', priceInr: 1599, compareAtPriceInr: 1999, description: 'BIS-certified lithium polymer power bank with dual USB-A and Type-C.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 50, rating: 4.7, reviewCount: 65 },
  { id: 'p-033', vendorId: 'v-11', brand: 'VoltEdge', name: 'Nylon-Braided 100W Type-C Cable (2m)', priceInr: 349, description: 'Tangle-free reinforced connector cable tested for 15,000+ bends.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 110, rating: 4.6, reviewCount: 44 },

  // v-12 PixelCraft Peripherals
  { id: 'p-034', vendorId: 'v-12', brand: 'PixelCraft', name: 'Silent Wireless Vertical Ergonomic Mouse', priceInr: 1199, compareAtPriceInr: 1499, description: 'Reduces wrist strain with 2400 DPI optical tracking and multi-device switch.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 29, rating: 4.7, reviewCount: 53 },
  { id: 'p-035', vendorId: 'v-12', brand: 'PixelCraft', name: '10-Inch Bi-Color LED Ring Light & Tripod', priceInr: 1299, description: '3 color temperature modes and 10 brightness levels for calls & reels.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 22, rating: 4.6, reviewCount: 48 },
  { id: 'p-036', vendorId: 'v-12', brand: 'PixelCraft', name: 'Extended Vegan Leather Desk Mat (90x40cm)', priceInr: 699, description: 'Water-resistant dual-sided desk pad in midnight blue and slate.', categorySlug: 'electronics', categoryName: 'Electronics & Accessories', inStock: true, stockCount: 41, rating: 4.8, reviewCount: 39 },

  // v-13 Clay & Copper Kitchens
  { id: 'p-037', vendorId: 'v-13', brand: 'Clay & Copper', name: 'Pre-Seasoned Cast Iron Skillet (10 inch)', priceInr: 1399, compareAtPriceInr: 1750, description: 'Heavy-gauge toxin-free cast iron pan for dosas, searing, and baking.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 24, rating: 4.9, reviewCount: 91, isTrending: true },
  { id: 'p-038', vendorId: 'v-13', brand: 'Clay & Copper', name: 'Hammered Pure Copper Water Bottle (1L)', priceInr: 799, compareAtPriceInr: 999, description: 'Leak-proof jointless Ayurvedic copper bottle with silicone ring.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 55, rating: 4.8, reviewCount: 77 },
  { id: 'p-039', vendorId: 'v-13', brand: 'Clay & Copper', name: 'Hand-Glazed Stoneware Coffee Mugs (Set of 2)', priceInr: 649, description: 'Microwave-safe 300ml ceramic mugs in cobalt blue speckled glaze.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 32, rating: 4.7, reviewCount: 42 },

  // v-14 Panipat Weave & Linen
  { id: 'p-040', vendorId: 'v-14', brand: 'Panipat Weave', name: '300TC Percale Cotton Queen Bedsheet Set', priceInr: 1699, compareAtPriceInr: 2199, description: 'Crisp, cool-touch combed cotton bedsheet with 2 matching pillow covers.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 28, rating: 4.7, reviewCount: 69 },
  { id: 'p-041', vendorId: 'v-14', brand: 'Panipat Weave', name: 'Plush 550 GSM Cotton Bath Towels (Set of 2)', priceInr: 899, description: 'Highly absorbent quick-dry combed cotton towels in navy and white.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 44, rating: 4.6, reviewCount: 48 },
  { id: 'p-042', vendorId: 'v-14', brand: 'Panipat Weave', name: 'Handwoven Cotton Dining Table Runner', priceInr: 499, description: 'Minimalist geometric weave runner (14x72 inches) for 6-seater tables.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 36, rating: 4.5, reviewCount: 26 },

  // v-15 Madras Brass & Steel
  { id: 'p-043', vendorId: 'v-15', brand: 'Madras Metals', name: 'Traditional Brass South Indian Filter Coffee Maker', priceInr: 1199, compareAtPriceInr: 1450, description: 'Authentic 250ml brass decoction brewer for rich morning filter kaapi.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 21, rating: 4.9, reviewCount: 114 },
  { id: 'p-044', vendorId: 'v-15', brand: 'Madras Metals', name: '3-Tier Stainless Steel Lunch Tiffin Carrier', priceInr: 680, description: 'Food-grade 304 stainless steel leak-resistant dabba with locking clip.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 47, rating: 4.8, reviewCount: 62 },
  { id: 'p-045', vendorId: 'v-15', brand: 'Madras Metals', name: 'Handcrafted Brass Urli Bowl (8 inch)', priceInr: 1450, description: 'Festive tabletop brass bowl for floating flowers and tea-light candles.', categorySlug: 'home-kitchen', categoryName: 'Home & Kitchen', inStock: true, stockCount: 16, rating: 4.9, reviewCount: 54 },

  // v-16 VedaRoot Apothecary
  { id: 'p-046', vendorId: 'v-16', brand: 'VedaRoot', name: 'Organic Ashwagandha Root Powder (250g)', priceInr: 349, compareAtPriceInr: 420, description: 'Lab-tested Nagori ashwagandha root finely milled for stress & vitality.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 58, rating: 4.8, reviewCount: 93, isTrending: true },
  { id: 'p-047', vendorId: 'v-16', brand: 'VedaRoot', name: 'Triphala Churna Digestive Blend (200g)', priceInr: 220, description: 'Equal-parts amla, bibhitaki, and haritaki sourced from Uttarakhand.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 45, rating: 4.7, reviewCount: 57 },
  { id: 'p-048', vendorId: 'v-16', brand: 'VedaRoot', name: 'Cold-Pressed Virgin Coconut Oil (500ml)', priceInr: 399, description: 'Multi-purpose unrefined oil for oil pulling, hair, and skin nourishment.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 39, rating: 4.9, reviewCount: 54 },

  // v-17 Nilgiri Leaf & Tea Co.
  { id: 'p-049', vendorId: 'v-17', brand: 'Nilgiri Leaf', name: 'Nilgiri Whole-Leaf Green Tea (150g)', priceInr: 360, compareAtPriceInr: 425, description: 'Antioxidant-rich high-elevation green tea with zero bitterness.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 42, rating: 4.8, reviewCount: 68 },
  { id: 'p-050', vendorId: 'v-17', brand: 'Nilgiri Leaf', name: 'Raw Multiflora Forest Honey (500g)', priceInr: 490, description: 'Unheated, NMR-tested wildflower honey harvested ethically in the Nilgiris.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 31, rating: 4.9, reviewCount: 74 },
  { id: 'p-051', vendorId: 'v-17', brand: 'Nilgiri Leaf', name: 'Soothing Chamomile & Tulsi Infusion (100g)', priceInr: 310, description: 'Caffeine-free bedtime herbal tea blend with whole chamomile blossoms.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 27, rating: 4.6, reviewCount: 35 },

  // v-18 Botanica Skin Studio
  { id: 'p-052', vendorId: 'v-18', brand: 'Botanica', name: 'Saffron Kumkumadi Radiance Face Serum (30ml)', priceInr: 699, compareAtPriceInr: 899, description: 'Lightweight Ayurvedic facial oil with Kashmiri kesar and vetiver.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 25, rating: 4.7, reviewCount: 49 },
  { id: 'p-053', vendorId: 'v-18', brand: 'Botanica', name: 'Kannauj Steam-Distilled Rosewater Mist (100ml)', priceInr: 249, description: '100% pure Damask rose hydrosol toner with zero synthetic fragrance.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 50, rating: 4.8, reviewCount: 41 },
  { id: 'p-054', vendorId: 'v-18', brand: 'Botanica', name: 'Haldi & Sandalwood Handmade Bath Bar (Pack of 3)', priceInr: 330, description: 'Cold-process glycerin-rich soaps cured for 4 weeks.', categorySlug: 'health-wellness', categoryName: 'Health & Wellness', inStock: true, stockCount: 37, rating: 4.6, reviewCount: 28 },

  // v-19 College Street Bookhouse
  { id: 'p-055', vendorId: 'v-19', brand: 'College Street Press', name: 'The Bengal Literary Classics Boxed Set (3 Vols)', priceInr: 899, compareAtPriceInr: 1150, description: 'Translated editions of timeless short stories and novellas.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 24, rating: 4.9, reviewCount: 116, isTrending: true },
  { id: 'p-056', vendorId: 'v-19', brand: 'College Street Press', name: 'Indian Culinary Heritage Hardcover', priceInr: 650, description: 'Illustrated regional recipe compendium covering 28 Indian states.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 19, rating: 4.8, reviewCount: 79 },
  { id: 'p-057', vendorId: 'v-19', brand: 'College Street Press', name: 'Pocket World Atlas & Reference Guide', priceInr: 320, description: 'Updated political & physical maps with crisp matte print.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 46, rating: 4.7, reviewCount: 52 },

  // v-20 Inkwell & Paper Co.
  { id: 'p-058', vendorId: 'v-20', brand: 'Inkwell', name: 'A5 120 GSM Dotted Hardbound Journal', priceInr: 420, compareAtPriceInr: 499, description: 'Fountain-pen friendly ivory paper with 192 numbered pages and ribbon.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 65, rating: 4.8, reviewCount: 64 },
  { id: 'p-059', vendorId: 'v-20', brand: 'Inkwell', name: 'Classic Fine-Nib Brass Fountain Pen', priceInr: 799, description: 'Balanced metal-body fountain pen with converter and 2 ink cartridges.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 30, rating: 4.7, reviewCount: 45 },
  { id: 'p-060', vendorId: 'v-20', brand: 'Inkwell', name: 'Undated Weekly Desk Productivity Planner', priceInr: 349, description: '52-sheet tear-off desk pad for sprint goals and daily time blocking.', categorySlug: 'books-stationery', categoryName: 'Books & Stationery', inStock: true, stockCount: 48, rating: 4.6, reviewCount: 37 },

  // v-21 Kutch Craft Guild
  { id: 'p-061', vendorId: 'v-21', brand: 'Kutch Guild', name: 'Hand-Embroidered Kutchi Mirror-Work Tote Bag', priceInr: 950, compareAtPriceInr: 1200, description: 'Spacious cotton canvas tote adorned with traditional Aari embroidery.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 22, rating: 4.9, reviewCount: 71, isTrending: true },
  { id: 'p-062', vendorId: 'v-21', brand: 'Kutch Guild', name: 'Terracotta Hand-Painted Tabletop Planters (Set of 2)', priceInr: 680, description: 'Breathable clay pots with drainage holes and folk motifs.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 29, rating: 4.7, reviewCount: 52 },
  { id: 'p-063', vendorId: 'v-21', brand: 'Kutch Guild', name: 'Framed Rogan Art Tree of Life (12x16 inch)', priceInr: 1899, description: 'Heritage castor-oil pigment painting on handloom cloth.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 9, rating: 4.9, reviewCount: 36 },

  // v-22 Channapatna Toy & Craft
  { id: 'p-064', vendorId: 'v-22', brand: 'Channapatna Crafts', name: 'Natural Lacquer Wooden Stacking Rings', priceInr: 499, compareAtPriceInr: 599, description: 'Child-safe vegetable-dyed ivory wood toddler toy with smooth edges.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 40, rating: 4.9, reviewCount: 68 },
  { id: 'p-065', vendorId: 'v-22', brand: 'Channapatna Crafts', name: 'Hand-Turned Wooden Pen & Phone Stand', priceInr: 399, description: 'Minimalist lacquered desk organizer crafted in Channapatna.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 53, rating: 4.7, reviewCount: 44 },
  { id: 'p-066', vendorId: 'v-22', brand: 'Channapatna Crafts', name: 'Classic Wooden Chess Set (Foldable Board)', priceInr: 1299, description: 'Weighted hand-carved pieces stored inside a felt-lined wooden box.', categorySlug: 'handmade-crafts', categoryName: 'Handmade & Crafts', inStock: true, stockCount: 17, rating: 4.8, reviewCount: 43 },

  // v-23 Jalandhar Pro Sports
  { id: 'p-067', vendorId: 'v-23', brand: 'Jalandhar Pro', name: 'Grade-A Kashmir Willow Cricket Bat (Full Size)', priceInr: 1999, compareAtPriceInr: 2499, description: 'Pre-knocked thick-edge bat with Singapore cane handle for leather/tennis ball.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 21, rating: 4.8, reviewCount: 95 },
  { id: 'p-068', vendorId: 'v-23', brand: 'Jalandhar Pro', name: 'Graphite Badminton Racquet & Cover', priceInr: 1250, description: 'Lightweight 84g isometric frame strung at 24 lbs tension.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 34, rating: 4.7, reviewCount: 66 },
  { id: 'p-069', vendorId: 'v-23', brand: 'Jalandhar Pro', name: 'Speed Agility Ladder & 10 Training Cones', priceInr: 649, description: '4-meter flat-rung agility kit with carry bag for football & fitness.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 45, rating: 4.6, reviewCount: 41 },

  // v-24 Prana Yoga & Active
  { id: 'p-070', vendorId: 'v-24', brand: 'Prana Active', name: 'Eco-Cork & Natural Rubber Yoga Mat (6mm)', priceInr: 1799, compareAtPriceInr: 2199, description: 'Non-slip antimicrobial cork surface with alignment lines and strap.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 26, rating: 4.8, reviewCount: 58 },
  { id: 'p-071', vendorId: 'v-24', brand: 'Prana Active', name: '5-Level Fabric Resistance Band Set', priceInr: 699, description: 'Non-roll woven glute & strength bands from light to extra-heavy.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 49, rating: 4.6, reviewCount: 43 },
  { id: 'p-072', vendorId: 'v-24', brand: 'Prana Active', name: 'Breathable Combed Cotton Track Pants', priceInr: 899, description: 'Tapered athletic joggers with zippered pockets for daily training.', categorySlug: 'sports-fitness', categoryName: 'Sports & Fitness', inStock: true, stockCount: 31, rating: 4.5, reviewCount: 37 },

  // v-25 Paws & Tails Pet Mart
  { id: 'p-073', vendorId: 'v-25', brand: 'Paws & Tails', name: 'Grain-Free Chicken & Sweet Potato Dog Treats (400g)', priceInr: 399, compareAtPriceInr: 460, description: 'High-protein dehydrated training bites with zero artificial preservatives.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 44, rating: 4.8, reviewCount: 79 },
  { id: 'p-074', vendorId: 'v-25', brand: 'Paws & Tails', name: 'Soothing Oatmeal & Aloe Pet Shampoo (500ml)', priceInr: 349, description: 'pH-balanced sulphate-free wash for sensitive dog and cat coats.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 38, rating: 4.7, reviewCount: 56 },
  { id: 'p-075', vendorId: 'v-25', brand: 'Paws & Tails', name: 'Interactive Feather & Catnip Wand Set', priceInr: 279, description: 'Retractable teaser wand with 3 replaceable natural feather attachments.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 52, rating: 4.8, reviewCount: 47 },

  // v-26 HappyWoof Bakery & Care
  { id: 'p-076', vendorId: 'v-26', brand: 'HappyWoof', name: 'Peanut Butter & Oat Pupcakes (Box of 4)', priceInr: 360, compareAtPriceInr: 420, description: 'Xylitol-free dog-safe celebration cupcakes topped with yogurt frosting.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 18, rating: 4.9, reviewCount: 53 },
  { id: 'p-077', vendorId: 'v-26', brand: 'HappyWoof', name: 'Heavy-Duty Braided Cotton Rope Chew Toy', priceInr: 299, description: 'Helps clean teeth and satisfy heavy chewers safely.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 41, rating: 4.6, reviewCount: 39 },
  { id: 'p-078', vendorId: 'v-26', brand: 'HappyWoof', name: 'Washable Bolster Plush Pet Bed (Medium)', priceInr: 1499, description: 'Orthopedic polyfill cushion with removable machine-washable cotton cover.', categorySlug: 'pet-care', categoryName: 'Pet Care & Supplies', inStock: true, stockCount: 15, rating: 4.7, reviewCount: 35 },
];

export const PRODUCTS: Product[] = RAW_PRODUCTS.map((item, idx) => {
  const vendor = VENDORS.find((v) => v.id === item.vendorId);
  const brand = item.brand ?? vendor?.name ?? 'LOCAL MARKET';
  const gallery = makeProductGallery(item.name, item.categorySlug, brand, idx);
  // Deterministic staggered creation dates for "Newest" sort
  const day = String((idx % 28) + 1).padStart(2, '0');
  const month = idx < 39 ? '10' : '11';
  const createdAt = `2026-${month}-${day}`;
  const popularityScore = item.reviewCount * 2 + (item.isTrending ? 120 : 0);

  return {
    ...item,
    brand,
    slug: toSlug(item.name),
    imageUrl: gallery[0],
    images: gallery,
    createdAt,
    popularityScore,
  };
});
