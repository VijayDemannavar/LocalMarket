-- Stage 5: Cart Sync, Coupons, Multi-Vendor Orders, Payments, Refunds & Atomic RPCs
-- Fully idempotent & aligned with DATABASE_DESIGN.md and SECURITY_PLAN.md

-- 1. Authoritative Catalog Products (server-side price & stock source of truth)
CREATE TABLE IF NOT EXISTS public.catalog_products (
  id text PRIMARY KEY,
  vendor_id text NOT NULL,
  vendor_name text NOT NULL,
  name text NOT NULL,
  price_inr numeric(10,2) NOT NULL CHECK (price_inr > 0),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_products_vendor ON public.catalog_products(vendor_id, is_active);

DROP TRIGGER IF EXISTS trg_catalog_products_updated_at ON public.catalog_products;
CREATE TRIGGER trg_catalog_products_updated_at
  BEFORE UPDATE ON public.catalog_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.catalog_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view active catalog products" ON public.catalog_products;
CREATE POLICY "Public can view active catalog products"
  ON public.catalog_products FOR SELECT
  USING (is_active = true);

-- Seed authoritative prices & stock for all 78 sample products
INSERT INTO public.catalog_products (id, vendor_id, vendor_name, name, price_inr, stock_quantity, is_active)
VALUES
  ('p-001', 'v-01', 'GreenBasket Organics', 'Cold-Pressed Groundnut Oil (1L)', 340, 42, true),
  ('p-002', 'v-01', 'GreenBasket Organics', 'Organic Foxtail Millet (1kg)', 165, 60, true),
  ('p-003', 'v-01', 'GreenBasket Organics', 'Farm Fresh Weekly Veggie Box', 499, 18, true),
  ('p-004', 'v-02', 'Kaveri Kirana & Spices', 'Malnad Black Peppercorns (250g)', 260, 55, true),
  ('p-005', 'v-02', 'Kaveri Kirana & Spices', 'Aged Dehraduni Basmati Rice (5kg)', 720, 24, true),
  ('p-006', 'v-02', 'Kaveri Kirana & Spices', 'Stone-Ground Khapli Wheat Atta (5kg)', 440, 30, true),
  ('p-007', 'v-03', 'Deccan Harvest Co-op', 'Unpolished Toor Dal (1kg)', 185, 70, true),
  ('p-008', 'v-03', 'Deccan Harvest Co-op', 'Natural Sugarcane Jaggery Powder (1kg)', 145, 48, true),
  ('p-009', 'v-03', 'Deccan Harvest Co-op', 'Telangana Sona Masoori Rice (5kg)', 460, 0, true),
  ('p-010', 'v-04', 'Bombay Crust Bakery', 'Country Multigrain Sourdough Loaf', 290, 22, true),
  ('p-011', 'v-04', 'Bombay Crust Bakery', 'French Butter Croissants (Pack of 4)', 380, 16, true),
  ('p-012', 'v-04', 'Bombay Crust Bakery', 'Roasted Almond & Orange Tea Cake', 450, 14, true),
  ('p-013', 'v-05', 'Bikaner Heritage Mithai', 'Pure Desi Ghee Kaju Katli (500g)', 620, 35, true),
  ('p-014', 'v-05', 'Bikaner Heritage Mithai', 'Kesar Motichoor Laddoo (500g)', 420, 29, true),
  ('p-015', 'v-05', 'Bikaner Heritage Mithai', 'Bikaneri Bhujia & Dry Fruit Mix (400g)', 230, 64, true),
  ('p-016', 'v-06', 'Cocoa & Cardamom Patisserie', 'Eggless Dark Chocolate Fudge Brownies (6 pcs)', 480, 20, true),
  ('p-017', 'v-06', 'Cocoa & Cardamom Patisserie', 'Filter Coffee & Cardamom Truffles (12 pcs)', 540, 15, true),
  ('p-018', 'v-06', 'Cocoa & Cardamom Patisserie', 'Pistachio Rose Shortbread Cookies (250g)', 320, 28, true),
  ('p-019', 'v-07', 'Jaipur Looms Studio', 'Sanganeri Block-Print Cotton Kurta', 1299, 34, true),
  ('p-020', 'v-07', 'Jaipur Looms Studio', 'Indigo Dabu Handloom Dupatta', 799, 26, true),
  ('p-021', 'v-07', 'Jaipur Looms Studio', 'Jaipuri Quilted Cotton Nehru Jacket', 1850, 12, true),
  ('p-022', 'v-08', 'Kochi Cotton Collective', 'Kerala Kasavu Handloom Cotton Shirt', 1150, 25, true),
  ('p-023', 'v-08', 'Kochi Cotton Collective', 'Coastal Breeze Pure Linen Trousers', 1599, 19, true),
  ('p-024', 'v-08', 'Kochi Cotton Collective', 'Handwoven Mull Cotton Summer Stole', 550, 40, true),
  ('p-025', 'v-09', 'Lucknowi Chikankari House', 'Pastel Blue Georgette Chikankari Kurti', 1799, 21, true),
  ('p-026', 'v-09', 'Lucknowi Chikankari House', 'Ivory Modal Cotton Chikankari Palazzo Set', 2499, 14, true),
  ('p-027', 'v-09', 'Lucknowi Chikankari House', 'Hand-Embroidered Cotton Men’s Kurta', 1499, 27, true),
  ('p-028', 'v-10', 'Nehru Place Tech Hub', '65W GaN Dual-Port USB-C Fast Charger', 1899, 45, true),
  ('p-029', 'v-10', 'Nehru Place Tech Hub', 'Aluminum Foldable Ergonomic Laptop Stand', 899, 62, true),
  ('p-030', 'v-10', 'Nehru Place Tech Hub', '7-in-1 USB-C 4K HDMI & SD Card Hub', 1499, 33, true),
  ('p-031', 'v-11', 'VoltEdge Audio & Gadgets', 'VoltEdge ANC Wireless Earbuds', 2199, 38, true),
  ('p-032', 'v-11', 'VoltEdge Audio & Gadgets', '20000mAh 22.5W Pocket Power Bank', 1599, 50, true),
  ('p-033', 'v-11', 'VoltEdge Audio & Gadgets', 'Nylon-Braided 100W Type-C Cable (2m)', 349, 110, true),
  ('p-034', 'v-12', 'PixelCraft Peripherals', 'Silent Wireless Vertical Ergonomic Mouse', 1199, 29, true),
  ('p-035', 'v-12', 'PixelCraft Peripherals', '10-Inch Bi-Color LED Ring Light & Tripod', 1299, 22, true),
  ('p-036', 'v-12', 'PixelCraft Peripherals', 'Extended Vegan Leather Desk Mat (90x40cm)', 699, 41, true),
  ('p-037', 'v-13', 'Clay & Copper Kitchens', 'Pre-Seasoned Cast Iron Skillet (10 inch)', 1399, 24, true),
  ('p-038', 'v-13', 'Clay & Copper Kitchens', 'Hammered Pure Copper Water Bottle (1L)', 799, 55, true),
  ('p-039', 'v-13', 'Clay & Copper Kitchens', 'Hand-Glazed Stoneware Coffee Mugs (Set of 2)', 649, 32, true),
  ('p-040', 'v-14', 'Panipat Weave & Linen', '300TC Percale Cotton Queen Bedsheet Set', 1699, 28, true),
  ('p-041', 'v-14', 'Panipat Weave & Linen', 'Plush 550 GSM Cotton Bath Towels (Set of 2)', 899, 44, true),
  ('p-042', 'v-14', 'Panipat Weave & Linen', 'Handwoven Cotton Dining Table Runner', 499, 36, true),
  ('p-043', 'v-15', 'Madras Brass & Steel', 'Traditional Brass South Indian Filter Coffee Maker', 1199, 21, true),
  ('p-044', 'v-15', 'Madras Brass & Steel', '3-Tier Stainless Steel Lunch Tiffin Carrier', 680, 47, true),
  ('p-045', 'v-15', 'Madras Brass & Steel', 'Handcrafted Brass Urli Bowl (8 inch)', 1450, 16, true),
  ('p-046', 'v-16', 'VedaRoot Apothecary', 'Organic Ashwagandha Root Powder (250g)', 349, 58, true),
  ('p-047', 'v-16', 'VedaRoot Apothecary', 'Triphala Churna Digestive Blend (200g)', 220, 45, true),
  ('p-048', 'v-16', 'VedaRoot Apothecary', 'Cold-Pressed Virgin Coconut Oil (500ml)', 399, 39, true),
  ('p-049', 'v-17', 'Nilgiri Leaf & Tea Co.', 'Nilgiri Whole-Leaf Green Tea (150g)', 360, 42, true),
  ('p-050', 'v-17', 'Nilgiri Leaf & Tea Co.', 'Raw Multiflora Forest Honey (500g)', 490, 31, true),
  ('p-051', 'v-17', 'Nilgiri Leaf & Tea Co.', 'Soothing Chamomile & Tulsi Infusion (100g)', 310, 27, true),
  ('p-052', 'v-18', 'Botanica Skin Studio', 'Saffron Kumkumadi Radiance Face Serum (30ml)', 699, 25, true),
  ('p-053', 'v-18', 'Botanica Skin Studio', 'Kannauj Steam-Distilled Rosewater Mist (100ml)', 249, 50, true),
  ('p-054', 'v-18', 'Botanica Skin Studio', 'Haldi & Sandalwood Handmade Bath Bar (Pack of 3)', 330, 37, true),
  ('p-055', 'v-19', 'College Street Bookhouse', 'The Bengal Literary Classics Boxed Set (3 Vols)', 899, 24, true),
  ('p-056', 'v-19', 'College Street Bookhouse', 'Indian Culinary Heritage Hardcover', 650, 19, true),
  ('p-057', 'v-19', 'College Street Bookhouse', 'Pocket World Atlas & Reference Guide', 320, 46, true),
  ('p-058', 'v-20', 'Inkwell & Paper Co.', 'A5 120 GSM Dotted Hardbound Journal', 420, 65, true),
  ('p-059', 'v-20', 'Inkwell & Paper Co.', 'Classic Fine-Nib Brass Fountain Pen', 799, 30, true),
  ('p-060', 'v-20', 'Inkwell & Paper Co.', 'Undated Weekly Desk Productivity Planner', 349, 48, true),
  ('p-061', 'v-21', 'Kutch Craft Guild', 'Hand-Embroidered Kutchi Mirror-Work Tote Bag', 950, 22, true),
  ('p-062', 'v-21', 'Kutch Craft Guild', 'Terracotta Hand-Painted Tabletop Planters (Set of 2)', 680, 29, true),
  ('p-063', 'v-21', 'Kutch Craft Guild', 'Framed Rogan Art Tree of Life (12x16 inch)', 1899, 9, true),
  ('p-064', 'v-22', 'Channapatna Toy & Craft', 'Natural Lacquer Wooden Stacking Rings', 499, 40, true),
  ('p-065', 'v-22', 'Channapatna Toy & Craft', 'Hand-Turned Wooden Pen & Phone Stand', 399, 53, true),
  ('p-066', 'v-22', 'Channapatna Toy & Craft', 'Classic Wooden Chess Set (Foldable Board)', 1299, 17, true),
  ('p-067', 'v-23', 'Jalandhar Pro Sports', 'Grade-A Kashmir Willow Cricket Bat (Full Size)', 1999, 21, true),
  ('p-068', 'v-23', 'Jalandhar Pro Sports', 'Graphite Badminton Racquet & Cover', 1250, 34, true),
  ('p-069', 'v-23', 'Jalandhar Pro Sports', 'Speed Agility Ladder & 10 Training Cones', 649, 45, true),
  ('p-070', 'v-24', 'Prana Yoga & Active', 'Eco-Cork & Natural Rubber Yoga Mat (6mm)', 1799, 26, true),
  ('p-071', 'v-24', 'Prana Yoga & Active', '5-Level Fabric Resistance Band Set', 699, 49, true),
  ('p-072', 'v-24', 'Prana Yoga & Active', 'Breathable Combed Cotton Track Pants', 899, 31, true),
  ('p-073', 'v-25', 'Paws & Tails Pet Mart', 'Grain-Free Chicken & Sweet Potato Dog Treats (400g)', 399, 44, true),
  ('p-074', 'v-25', 'Paws & Tails Pet Mart', 'Soothing Oatmeal & Aloe Pet Shampoo (500ml)', 349, 38, true),
  ('p-075', 'v-25', 'Paws & Tails Pet Mart', 'Interactive Feather & Catnip Wand Set', 279, 52, true),
  ('p-076', 'v-26', 'HappyWoof Bakery & Care', 'Peanut Butter & Oat Pupcakes (Box of 4)', 360, 18, true),
  ('p-077', 'v-26', 'HappyWoof Bakery & Care', 'Heavy-Duty Braided Cotton Rope Chew Toy', 299, 41, true),
  ('p-078', 'v-26', 'HappyWoof Bakery & Care', 'Washable Bolster Plush Pet Bed (Medium)', 1499, 15, true)
ON CONFLICT (id) DO NOTHING;

-- 2. Cart Items Table
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.catalog_products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user ON public.cart_items(user_id);

DROP TRIGGER IF EXISTS trg_cart_items_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can view own cart" ON public.cart_items;
CREATE POLICY "Customers can view own cart"
  ON public.cart_items FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers can insert own cart" ON public.cart_items;
CREATE POLICY "Customers can insert own cart"
  ON public.cart_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers can update own cart" ON public.cart_items;
CREATE POLICY "Customers can update own cart"
  ON public.cart_items FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Customers can delete own cart" ON public.cart_items;
CREATE POLICY "Customers can delete own cart"
  ON public.cart_items FOR DELETE
  USING (auth.uid() = user_id);

-- 3. Coupons Table
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id text,
  code text UNIQUE NOT NULL,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'flat')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_inr numeric(10,2) NOT NULL DEFAULT 0 CHECK (min_order_inr >= 0),
  max_discount_inr numeric(10,2),
  usage_limit integer,
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz NOT NULL DEFAULT (now() + interval '1 year'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CHECK (valid_until > valid_from)
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
CREATE POLICY "Anyone can view active coupons"
  ON public.coupons FOR SELECT
  USING (is_active = true AND valid_from <= now() AND valid_until >= now());

INSERT INTO public.coupons (shop_id, code, discount_type, discount_value, min_order_inr, max_discount_inr, is_active)
VALUES
  (NULL, 'LOCAL10', 'percentage', 10, 500, 250, true),
  (NULL, 'WELCOME100', 'flat', 100, 799, 100, true)
ON CONFLICT (code) DO NOTHING;

-- 4. Orders Table (One row per vendor per checkout, linked by checkout_group_id)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  checkout_group_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  vendor_id text NOT NULL,
  vendor_name text NOT NULL,
  shipping_address jsonb NOT NULL,
  subtotal_inr numeric(10,2) NOT NULL CHECK (subtotal_inr >= 0),
  discount_inr numeric(10,2) NOT NULL DEFAULT 0 CHECK (discount_inr >= 0),
  delivery_fee_inr numeric(10,2) NOT NULL DEFAULT 0 CHECK (delivery_fee_inr >= 0),
  total_inr numeric(10,2) NOT NULL CHECK (total_inr >= 0),
  coupon_code text,
  payment_method text NOT NULL CHECK (payment_method IN ('razorpay', 'cod')),
  payment_status text NOT NULL CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status text NOT NULL CHECK (order_status IN ('pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned')),
  cancellation_reason text,
  refund_request_status text NOT NULL DEFAULT 'none' CHECK (refund_request_status IN ('none', 'requested', 'approved', 'processed', 'rejected')),
  refund_request_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_status ON public.orders(vendor_id, order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_group ON public.orders(checkout_group_id);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can view own orders" ON public.orders;
CREATE POLICY "Customers can view own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = customer_id OR public.is_admin());

-- 5. Order Items Table
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.catalog_products(id) ON DELETE RESTRICT,
  vendor_id text NOT NULL,
  product_name text NOT NULL,
  product_image text,
  unit_price_inr numeric(10,2) NOT NULL CHECK (unit_price_inr > 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total_inr numeric(10,2) NOT NULL CHECK (line_total_inr >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_vendor ON public.order_items(vendor_id);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can view own order items" ON public.order_items;
CREATE POLICY "Customers can view own order items"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

-- 6. Payments Table
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  purpose text NOT NULL CHECK (purpose IN ('order_checkout', 'vendor_subscription')),
  checkout_group_id uuid,
  gateway text NOT NULL DEFAULT 'razorpay',
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  razorpay_signature text,
  method text,
  amount_inr numeric(10,2) NOT NULL CHECK (amount_inr > 0),
  status text NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded')),
  raw_webhook_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_group ON public.payments(checkout_group_id);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can view own payments" ON public.payments;
CREATE POLICY "Customers can view own payments"
  ON public.payments FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- 7. Payment Webhook Events (strict idempotency)
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text UNIQUE NOT NULL,
  event_type text NOT NULL,
  razorpay_order_id text,
  razorpay_payment_id text,
  processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only admins can read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Only admins can read webhook events"
  ON public.payment_webhook_events FOR SELECT
  USING (public.is_admin());

-- 8. Refunds Table
CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  payment_id uuid REFERENCES public.payments(id) ON DELETE RESTRICT,
  razorpay_refund_id text UNIQUE,
  amount_inr numeric(10,2) NOT NULL CHECK (amount_inr > 0),
  reason text,
  status text NOT NULL CHECK (status IN ('requested', 'pending', 'processed', 'failed')),
  initiated_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refunds_order ON public.refunds(order_id);

DROP TRIGGER IF EXISTS trg_refunds_updated_at ON public.refunds;
CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON public.refunds
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers can view own refunds" ON public.refunds;
CREATE POLICY "Customers can view own refunds"
  ON public.refunds FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = refunds.order_id
        AND (o.customer_id = auth.uid() OR public.is_admin())
    )
  );

-- 9. Atomic Checkout RPC (Server-side price, coupon, stock & multi-vendor splitting)
CREATE OR REPLACE FUNCTION public.create_checkout_orders(
  p_customer_id uuid,
  p_items jsonb,
  p_shipping_address jsonb,
  p_coupon_code text,
  p_payment_method text,
  p_idempotency_key uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_total numeric(10,2);
  v_existing_ids jsonb;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_vendor_ids text[] := ARRAY[]::text[];
  v_vendor_id text;
  v_vendor_name text;
  v_total_subtotal numeric(10,2) := 0;
  v_total_discount numeric(10,2) := 0;
  v_total_delivery numeric(10,2) := 0;
  v_grand_total numeric(10,2) := 0;
  v_coupon record;
  v_vendor_sub numeric(10,2);
  v_vendor_disc numeric(10,2);
  v_vendor_deliv numeric(10,2);
  v_vendor_total numeric(10,2);
  v_remaining_disc numeric(10,2);
  v_order_id uuid;
  v_order_num text;
  v_created_ids uuid[] := ARRAY[]::uuid[];
  v_idx integer := 0;
  v_vendor_count integer;
BEGIN
  IF p_payment_method NOT IN ('razorpay', 'cod') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  -- Idempotency check: prevent double checkout / duplicate orders
  SELECT COALESCE(SUM(total_inr), 0), jsonb_agg(id)
  INTO v_existing_total, v_existing_ids
  FROM public.orders
  WHERE checkout_group_id = p_idempotency_key
    AND customer_id = p_customer_id;

  IF v_existing_ids IS NOT NULL AND jsonb_array_length(v_existing_ids) > 0 THEN
    RETURN jsonb_build_object(
      'checkout_group_id', p_idempotency_key,
      'total_inr', v_existing_total,
      'order_ids', v_existing_ids,
      'idempotent', true
    );
  END IF;

  -- Lock & validate all requested items, decrement stock atomically
  CREATE TEMP TABLE IF NOT EXISTS _tmp_checkout_lines (
    product_id text,
    vendor_id text,
    vendor_name text,
    product_name text,
    product_image text,
    unit_price numeric(10,2),
    quantity integer,
    line_total numeric(10,2)
  ) ON COMMIT DROP;
  TRUNCATE _tmp_checkout_lines;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_item->>'product_id';
    END IF;

    SELECT * INTO v_prod
    FROM public.catalog_products
    WHERE id = v_item->>'product_id' AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found or unavailable', v_item->>'product_id';
    END IF;

    IF v_prod.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for "%" (available: %)', v_prod.name, v_prod.stock_quantity;
    END IF;

    UPDATE public.catalog_products
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_prod.id;

    INSERT INTO _tmp_checkout_lines
    VALUES (
      v_prod.id,
      v_prod.vendor_id,
      v_prod.vendor_name,
      v_prod.name,
      v_item->>'image_url',
      v_prod.price_inr,
      v_qty,
      v_prod.price_inr * v_qty
    );

    v_total_subtotal := v_total_subtotal + (v_prod.price_inr * v_qty);
    IF NOT (v_prod.vendor_id = ANY(v_vendor_ids)) THEN
      v_vendor_ids := array_append(v_vendor_ids, v_prod.vendor_id);
    END IF;
  END LOOP;

  -- Validate optional coupon
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = upper(trim(p_coupon_code))
      AND is_active = true
      AND valid_from <= now()
      AND valid_until >= now()
      AND (usage_limit IS NULL OR used_count < usage_limit)
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid or expired coupon code';
    END IF;

    IF v_total_subtotal < v_coupon.min_order_inr THEN
      RAISE EXCEPTION 'Minimum order of INR % required for coupon %', v_coupon.min_order_inr, v_coupon.code;
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_total_discount := round((v_total_subtotal * v_coupon.discount_value) / 100.0, 2);
    ELSE
      v_total_discount := v_coupon.discount_value;
    END IF;

    IF v_coupon.max_discount_inr IS NOT NULL AND v_total_discount > v_coupon.max_discount_inr THEN
      v_total_discount := v_coupon.max_discount_inr;
    END IF;

    IF v_total_discount > v_total_subtotal THEN
      v_total_discount := v_total_subtotal;
    END IF;

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  v_remaining_disc := v_total_discount;
  v_vendor_count := array_length(v_vendor_ids, 1);

  -- Create one order row per vendor
  FOREACH v_vendor_id IN ARRAY v_vendor_ids
  LOOP
    v_idx := v_idx + 1;
    SELECT COALESCE(SUM(line_total), 0), MAX(vendor_name)
    INTO v_vendor_sub, v_vendor_name
    FROM _tmp_checkout_lines
    WHERE vendor_id = v_vendor_id;

    IF v_idx = v_vendor_count THEN
      v_vendor_disc := v_remaining_disc;
    ELSIF v_total_subtotal > 0 THEN
      v_vendor_disc := round((v_total_discount * v_vendor_sub) / v_total_subtotal, 2);
      v_remaining_disc := v_remaining_disc - v_vendor_disc;
    ELSE
      v_vendor_disc := 0;
    END IF;

    -- Free delivery for vendor subtotal >= 499, else INR 49
    v_vendor_deliv := CASE WHEN v_vendor_sub >= 499 THEN 0 ELSE 49 END;
    v_vendor_total := GREATEST(0, v_vendor_sub - v_vendor_disc) + v_vendor_deliv;

    v_order_num := 'LM-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    INSERT INTO public.orders (
      order_number,
      checkout_group_id,
      customer_id,
      vendor_id,
      vendor_name,
      shipping_address,
      subtotal_inr,
      discount_inr,
      delivery_fee_inr,
      total_inr,
      coupon_code,
      payment_method,
      payment_status,
      order_status
    )
    VALUES (
      v_order_num,
      p_idempotency_key,
      p_customer_id,
      v_vendor_id,
      v_vendor_name,
      p_shipping_address,
      v_vendor_sub,
      v_vendor_disc,
      v_vendor_deliv,
      v_vendor_total,
      CASE WHEN v_total_discount > 0 THEN upper(trim(p_coupon_code)) ELSE NULL END,
      p_payment_method,
      'pending',
      CASE WHEN p_payment_method = 'cod' THEN 'confirmed' ELSE 'pending' END
    )
    RETURNING id INTO v_order_id;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      vendor_id,
      product_name,
      product_image,
      unit_price_inr,
      quantity,
      line_total_inr
    )
    SELECT
      v_order_id,
      product_id,
      vendor_id,
      product_name,
      product_image,
      unit_price,
      quantity,
      line_total
    FROM _tmp_checkout_lines
    WHERE vendor_id = v_vendor_id;

    v_created_ids := array_append(v_created_ids, v_order_id);
    v_total_delivery := v_total_delivery + v_vendor_deliv;
    v_grand_total := v_grand_total + v_vendor_total;
  END LOOP;

  -- Clear DB cart immediately for COD; for Razorpay, cleared on payment capture
  IF p_payment_method = 'cod' THEN
    DELETE FROM public.cart_items WHERE user_id = p_customer_id;
  END IF;

  RETURN jsonb_build_object(
    'checkout_group_id', p_idempotency_key,
    'total_inr', v_grand_total,
    'order_ids', to_jsonb(v_created_ids),
    'idempotent', false
  );
END;
$$;

-- 10. Idempotent Razorpay Capture Finalizer
CREATE OR REPLACE FUNCTION public.finalize_razorpay_payment(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_razorpay_signature text,
  p_method text,
  p_raw_payload jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay record;
BEGIN
  SELECT * INTO v_pay
  FROM public.payments
  WHERE razorpay_order_id = p_razorpay_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record not found for order %', p_razorpay_order_id;
  END IF;

  IF v_pay.status = 'captured' THEN
    RETURN;
  END IF;

  UPDATE public.payments
  SET
    razorpay_payment_id = COALESCE(p_razorpay_payment_id, razorpay_payment_id),
    razorpay_signature = COALESCE(p_razorpay_signature, razorpay_signature),
    method = COALESCE(p_method, method),
    status = 'captured',
    raw_webhook_payload = COALESCE(p_raw_payload, raw_webhook_payload)
  WHERE id = v_pay.id;

  IF v_pay.checkout_group_id IS NOT NULL THEN
    UPDATE public.orders
    SET payment_status = 'paid',
        order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END
    WHERE checkout_group_id = v_pay.checkout_group_id;

    DELETE FROM public.cart_items WHERE user_id = v_pay.user_id;
  END IF;
END;
$$;

-- 11. Idempotent Razorpay Failure Handler (Restores reserved stock)
CREATE OR REPLACE FUNCTION public.fail_razorpay_payment(
  p_razorpay_order_id text,
  p_raw_payload jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay record;
  v_oi record;
BEGIN
  SELECT * INTO v_pay
  FROM public.payments
  WHERE razorpay_order_id = p_razorpay_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_pay.status IN ('captured', 'failed') THEN
    RETURN;
  END IF;

  UPDATE public.payments
  SET status = 'failed',
      raw_webhook_payload = COALESCE(p_raw_payload, raw_webhook_payload)
  WHERE id = v_pay.id;

  IF v_pay.checkout_group_id IS NOT NULL THEN
    -- Restore stock atomically
    FOR v_oi IN
      SELECT oi.product_id, oi.quantity
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE o.checkout_group_id = v_pay.checkout_group_id
        AND o.order_status <> 'cancelled'
    LOOP
      UPDATE public.catalog_products
      SET stock_quantity = stock_quantity + v_oi.quantity
      WHERE id = v_oi.product_id;
    END LOOP;

    UPDATE public.orders
    SET payment_status = 'failed',
        order_status = 'cancelled',
        cancellation_reason = 'Payment failed or expired'
    WHERE checkout_group_id = v_pay.checkout_group_id;
  END IF;
END;
$$;

-- 12. Customer Order Cancellation & Refund Request RPCs
CREATE OR REPLACE FUNCTION public.cancel_customer_order(
  p_order_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord record;
  v_oi record;
  v_pay_id uuid;
BEGIN
  SELECT * INTO v_ord
  FROM public.orders
  WHERE id = p_order_id AND customer_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_ord.order_status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Order can no longer be cancelled after packing';
  END IF;

  -- Restore stock
  FOR v_oi IN
    SELECT product_id, quantity FROM public.order_items WHERE order_id = v_ord.id
  LOOP
    UPDATE public.catalog_products
    SET stock_quantity = stock_quantity + v_oi.quantity
    WHERE id = v_oi.product_id;
  END LOOP;

  IF v_ord.payment_status = 'paid' THEN
    SELECT id INTO v_pay_id
    FROM public.payments
    WHERE checkout_group_id = v_ord.checkout_group_id AND status = 'captured'
    LIMIT 1;

    INSERT INTO public.refunds (order_id, payment_id, amount_inr, reason, status, initiated_by)
    VALUES (v_ord.id, v_pay_id, v_ord.total_inr, COALESCE(NULLIF(trim(p_reason), ''), 'Customer cancelled order'), 'requested', auth.uid());
  END IF;

  UPDATE public.orders
  SET
    order_status = 'cancelled',
    cancellation_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by customer'),
    refund_request_status = CASE WHEN v_ord.payment_status = 'paid' THEN 'requested' ELSE 'none' END,
    refund_request_reason = CASE WHEN v_ord.payment_status = 'paid' THEN COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by customer') ELSE NULL END
  WHERE id = v_ord.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.request_order_refund(
  p_order_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord record;
  v_pay_id uuid;
BEGIN
  SELECT * INTO v_ord
  FROM public.orders
  WHERE id = p_order_id AND customer_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_ord.payment_status <> 'paid' THEN
    RAISE EXCEPTION 'Refunds apply only to paid orders';
  END IF;

  IF v_ord.refund_request_status <> 'none' THEN
    RAISE EXCEPTION 'Refund has already been requested for this order';
  END IF;

  SELECT id INTO v_pay_id
  FROM public.payments
  WHERE checkout_group_id = v_ord.checkout_group_id AND status = 'captured'
  LIMIT 1;

  INSERT INTO public.refunds (order_id, payment_id, amount_inr, reason, status, initiated_by)
  VALUES (v_ord.id, v_pay_id, v_ord.total_inr, COALESCE(NULLIF(trim(p_reason), ''), 'Refund requested by customer'), 'requested', auth.uid());

  UPDATE public.orders
  SET
    refund_request_status = 'requested',
    refund_request_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Refund requested by customer')
  WHERE id = v_ord.id;
END;
$$;
