-- Stage 7: Vendor Dashboard, Product Approval Workflow, PhonePe & Paytm Payment Support
-- Fully idempotent & preserves all Stage 4, 5, 6 tables, historical orders, and payment records.

-- 1. Extend catalog_products for Vendor Product Submission & Admin Approval
ALTER TABLE public.catalog_products
  ADD COLUMN IF NOT EXISTS shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS category_slug text NOT NULL DEFAULT 'groceries',
  ADD COLUMN IF NOT EXISTS compare_at_price_inr numeric(10,2),
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'approved'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_catalog_products_approval
  ON public.catalog_products(approval_status, is_active, category_slug);

CREATE INDEX IF NOT EXISTS idx_catalog_products_owner
  ON public.catalog_products(owner_user_id, approval_status);

-- Prevent vendors from self-approving products or altering review fields
CREATE OR REPLACE FUNCTION public.protect_product_approval_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '');
BEGIN
  IF (
    NEW.approval_status IS DISTINCT FROM OLD.approval_status
    OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
    OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
    OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
    OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
  ) THEN
    IF jwt_role <> 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized modification of product approval fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_catalog_products_protect_approval ON public.catalog_products;
CREATE TRIGGER trg_catalog_products_protect_approval
  BEFORE UPDATE ON public.catalog_products
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_product_approval_fields();

-- Update catalog_products RLS: Customers see only approved+active; Vendors manage only their own
DROP POLICY IF EXISTS "Public can view active catalog products" ON public.catalog_products;
CREATE POLICY "Public can view active catalog products"
  ON public.catalog_products FOR SELECT
  USING (
    (is_active = true AND approval_status = 'approved')
    OR auth.uid() = owner_user_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Approved vendors can submit pending products" ON public.catalog_products;
CREATE POLICY "Approved vendors can submit pending products"
  ON public.catalog_products FOR INSERT
  WITH CHECK (
    public.is_approved_vendor()
    AND auth.uid() = owner_user_id
    AND approval_status = 'pending'
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
  );

DROP POLICY IF EXISTS "Approved vendors can update own products" ON public.catalog_products;
CREATE POLICY "Approved vendors can update own products"
  ON public.catalog_products FOR UPDATE
  USING ((public.is_approved_vendor() AND auth.uid() = owner_user_id) OR public.is_admin())
  WITH CHECK ((public.is_approved_vendor() AND auth.uid() = owner_user_id) OR public.is_admin());

DROP POLICY IF EXISTS "Approved vendors can delete own products" ON public.catalog_products;
CREATE POLICY "Approved vendors can delete own products"
  ON public.catalog_products FOR DELETE
  USING ((public.is_approved_vendor() AND auth.uid() = owner_user_id) OR public.is_admin());

-- Admin RPC: Approve or Reject Vendor Product
CREATE OR REPLACE FUNCTION public.review_vendor_product(
  p_product_id text,
  p_decision text,
  p_rejection_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prod record;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  SELECT * INTO v_prod
  FROM public.catalog_products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF p_decision = 'rejected' AND (p_rejection_reason IS NULL OR trim(p_rejection_reason) = '') THEN
    RAISE EXCEPTION 'Rejection reason is required';
  END IF;

  UPDATE public.catalog_products
  SET
    approval_status = p_decision,
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    rejection_reason = CASE WHEN p_decision = 'rejected' THEN trim(p_rejection_reason) ELSE NULL END
  WHERE id = p_product_id;

  IF v_prod.owner_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
      v_prod.owner_user_id,
      CASE WHEN p_decision = 'approved' THEN 'Product Approved!' ELSE 'Product Needs Changes' END,
      CASE
        WHEN p_decision = 'approved' THEN 'Your product "' || v_prod.name || '" is now approved and visible to customers.'
        ELSE 'Your product "' || v_prod.name || '" was not approved. Reason: ' || trim(p_rejection_reason)
      END,
      'product_review',
      '/vendor/products'
    );
  END IF;

  RETURN jsonb_build_object('product_id', p_product_id, 'approval_status', p_decision);
END;
$$;

REVOKE ALL ON FUNCTION public.review_vendor_product(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_product(text, text, text) TO authenticated;

-- 2. Product Images Storage Bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  2097152, -- 2 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Approved vendors can upload product images" ON storage.objects;
CREATE POLICY "Approved vendors can upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_approved_vendor()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Approved vendors can delete own product images" ON storage.objects;
CREATE POLICY "Approved vendors can delete own product images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'product-images'
    AND public.is_approved_vendor()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Vendor Order Isolation & Status Management
DROP POLICY IF EXISTS "Approved vendors can view own shop orders" ON public.orders;
CREATE POLICY "Approved vendors can view own shop orders"
  ON public.orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.shops s
      WHERE s.vendor_id = auth.uid()
        AND s.approval_status = 'approved'
        AND (s.id::text = orders.vendor_id OR s.slug = orders.vendor_id)
    )
  );

DROP POLICY IF EXISTS "Approved vendors can view own shop order items" ON public.order_items;
CREATE POLICY "Approved vendors can view own shop order items"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.shops s ON (s.id::text = o.vendor_id OR s.slug = o.vendor_id)
      WHERE o.id = order_items.order_id
        AND s.vendor_id = auth.uid()
        AND s.approval_status = 'approved'
    )
  );

CREATE OR REPLACE FUNCTION public.vendor_update_order_status(
  p_order_id uuid,
  p_new_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord record;
BEGIN
  IF NOT public.is_approved_vendor() THEN
    RAISE EXCEPTION 'Unauthorized: Approved vendor access required';
  END IF;

  IF p_new_status NOT IN ('confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered') THEN
    RAISE EXCEPTION 'Invalid order status transition: %', p_new_status;
  END IF;

  SELECT o.* INTO v_ord
  FROM public.orders o
  JOIN public.shops s ON (s.id::text = o.vendor_id OR s.slug = o.vendor_id)
  WHERE o.id = p_order_id
    AND s.vendor_id = auth.uid()
    AND s.approval_status = 'approved'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found for your shop';
  END IF;

  IF v_ord.order_status IN ('cancelled', 'returned') THEN
    RAISE EXCEPTION 'Cannot update a cancelled or returned order';
  END IF;

  UPDATE public.orders
  SET order_status = p_new_status
  WHERE id = v_ord.id;

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    v_ord.customer_id,
    'Order ' || v_ord.order_number || ' Updated',
    'Your order from ' || v_ord.vendor_name || ' is now ' || replace(p_new_status, '_', ' ') || '.',
    'order',
    '/account/orders/' || v_ord.id::text
  );
END;
$$;

REVOKE ALL ON FUNCTION public.vendor_update_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_update_order_status(uuid, text) TO authenticated;

-- 4. Product & Shop Reviews Table (for Vendor Dashboard Reviews & Replies)
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.catalog_products(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  vendor_reply text,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_shop ON public.product_reviews(shop_id, created_at DESC);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view product reviews" ON public.product_reviews;
CREATE POLICY "Anyone can view product reviews"
  ON public.product_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Customers can create reviews" ON public.product_reviews;
CREATE POLICY "Customers can create reviews"
  ON public.product_reviews FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

CREATE OR REPLACE FUNCTION public.reply_to_product_review(
  p_review_id uuid,
  p_reply text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_approved_vendor() THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.product_reviews r
  SET vendor_reply = trim(p_reply),
      replied_at = now()
  FROM public.shops s
  WHERE r.id = p_review_id
    AND r.shop_id = s.id
    AND s.vendor_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Review not found for your shop';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.reply_to_product_review(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reply_to_product_review(uuid, text) TO authenticated;

-- 5. PhonePe & Paytm Payment Support (Preserving historical Razorpay records)
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS provider_order_id text,
  ADD COLUMN IF NOT EXISTS provider_transaction_id text,
  ADD COLUMN IF NOT EXISTS provider_checksum text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_gateway_provider_order
  ON public.payments(gateway, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

-- Pre-index conflict check (run before applying if migrating existing data):
-- SELECT checkout_group_id, COUNT(*) AS active_count
-- FROM public.payments
-- WHERE purpose = 'order_checkout'
--   AND checkout_group_id IS NOT NULL
--   AND status IN ('created', 'authorized', 'captured')
-- GROUP BY checkout_group_id
-- HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_one_active_checkout
  ON public.payments(checkout_group_id)
  WHERE purpose = 'order_checkout'
    AND checkout_group_id IS NOT NULL
    AND status IN ('created', 'authorized', 'captured');

ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS gateway text,
  ADD COLUMN IF NOT EXISTS provider_order_id text,
  ADD COLUMN IF NOT EXISTS provider_transaction_id text;

-- Update orders.payment_method check to allow 'phonepe', 'paytm', 'cod' (keeping 'razorpay' for historical rows)
DO $$
DECLARE
  c_name text;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.orders'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%payment_method%';
  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_method_check
  CHECK (payment_method IN ('razorpay', 'phonepe', 'paytm', 'cod'));

-- Update create_checkout_orders to accept 'phonepe', 'paytm', 'cod'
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
  IF coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '') <> 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized: service_role required';
  END IF;

  -- Serialize concurrent COD / PhonePe / Paytm requests for the same checkout idempotency key
  PERFORM pg_advisory_xact_lock(hashtext('checkout:' || p_idempotency_key::text)::bigint);

  IF p_payment_method NOT IN ('phonepe', 'paytm', 'cod') THEN
    RAISE EXCEPTION 'Invalid payment method: %', p_payment_method;
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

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
    WHERE id = v_item->>'product_id'
      AND is_active = true
      AND approval_status = 'approved'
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

    v_vendor_deliv := CASE WHEN v_vendor_sub >= 499 THEN 0 ELSE 49 END;
    v_vendor_total := GREATEST(0, v_vendor_sub - v_vendor_disc) + v_vendor_deliv;

    v_order_num := 'LM-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    INSERT INTO public.orders (
      order_number, checkout_group_id, customer_id, vendor_id, vendor_name,
      shipping_address, subtotal_inr, discount_inr, delivery_fee_inr, total_inr,
      coupon_code, payment_method, payment_status, order_status
    )
    VALUES (
      v_order_num, p_idempotency_key, p_customer_id, v_vendor_id, v_vendor_name,
      p_shipping_address, v_vendor_sub, v_vendor_disc, v_vendor_deliv, v_vendor_total,
      CASE WHEN v_total_discount > 0 THEN upper(trim(p_coupon_code)) ELSE NULL END,
      p_payment_method, 'pending',
      CASE WHEN p_payment_method = 'cod' THEN 'confirmed' ELSE 'pending' END
    )
    RETURNING id INTO v_order_id;

    INSERT INTO public.order_items (
      order_id, product_id, vendor_id, product_name, product_image,
      unit_price_inr, quantity, line_total_inr
    )
    SELECT v_order_id, product_id, vendor_id, product_name, product_image, unit_price, quantity, line_total
    FROM _tmp_checkout_lines
    WHERE vendor_id = v_vendor_id;

    v_created_ids := array_append(v_created_ids, v_order_id);
    v_total_delivery := v_total_delivery + v_vendor_deliv;
    v_grand_total := v_grand_total + v_vendor_total;
  END LOOP;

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

REVOKE ALL ON FUNCTION public.create_checkout_orders(uuid, jsonb, jsonb, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_checkout_orders(uuid, jsonb, jsonb, text, text, uuid) TO service_role;

-- Atomic Checkout + Payment Intent RPC (prevents partial failures & duplicate active attempts)
CREATE OR REPLACE FUNCTION public.create_checkout_with_payment_intent(
  p_customer_id uuid,
  p_items jsonb,
  p_shipping_address jsonb,
  p_coupon_code text,
  p_payment_method text,
  p_idempotency_key uuid,
  p_provider_order_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_res jsonb;
  v_existing_pay record;
  v_total_inr numeric(10,2);
BEGIN
  IF coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '') <> 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized: service_role required';
  END IF;

  IF p_payment_method NOT IN ('phonepe', 'paytm') THEN
    RAISE EXCEPTION 'Payment intent RPC supports only phonepe or paytm';
  END IF;

  -- Acquire deterministic transaction-level advisory lock for this checkout group
  PERFORM pg_advisory_xact_lock(hashtext('checkout:' || p_idempotency_key::text)::bigint);

  -- Check for an existing active/captured payment attempt for this checkout group
  SELECT * INTO v_existing_pay
  FROM public.payments
  WHERE checkout_group_id = p_idempotency_key
    AND purpose = 'order_checkout'
    AND status IN ('created', 'authorized', 'captured')
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing_pay.user_id <> p_customer_id THEN
      RAISE EXCEPTION 'Unauthorized: checkout group belongs to another customer';
    END IF;

    RETURN jsonb_build_object(
      'checkout_group_id', p_idempotency_key,
      'total_inr', v_existing_pay.amount_inr,
      'existing_payment', true,
      'existing_gateway', v_existing_pay.gateway,
      'existing_provider_order_id', v_existing_pay.provider_order_id,
      'existing_status', v_existing_pay.status
    );
  END IF;

  -- Create or reuse checkout orders atomically in the same transaction
  v_order_res := public.create_checkout_orders(
    p_customer_id,
    p_items,
    p_shipping_address,
    p_coupon_code,
    p_payment_method,
    p_idempotency_key
  );

  v_total_inr := (v_order_res->>'total_inr')::numeric(10,2);

  INSERT INTO public.payments (
    user_id,
    purpose,
    checkout_group_id,
    gateway,
    provider_order_id,
    amount_inr,
    currency,
    status
  )
  VALUES (
    p_customer_id,
    'order_checkout',
    p_idempotency_key,
    p_payment_method,
    p_provider_order_id,
    v_total_inr,
    'INR',
    'created'
  );

  RETURN jsonb_build_object(
    'checkout_group_id', p_idempotency_key,
    'total_inr', v_total_inr,
    'order_ids', v_order_res->'order_ids',
    'existing_payment', false,
    'provider_order_id', p_provider_order_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_checkout_with_payment_intent(uuid, jsonb, jsonb, text, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_checkout_with_payment_intent(uuid, jsonb, jsonb, text, text, uuid, text) TO service_role;

-- Generic Gateway Finalizer (PhonePe & Paytm) - service_role ONLY
CREATE OR REPLACE FUNCTION public.finalize_gateway_payment(
  p_gateway text,
  p_provider_order_id text,
  p_provider_transaction_id text,
  p_provider_checksum text,
  p_expected_amount_inr numeric,
  p_expected_currency text,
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
  v_has_cancelled boolean := false;
  v_ord record;
BEGIN
  IF p_gateway NOT IN ('phonepe', 'paytm') THEN
    RAISE EXCEPTION 'Unsupported gateway: %', p_gateway;
  END IF;

  IF upper(coalesce(p_expected_currency, '')) <> 'INR' THEN
    RAISE EXCEPTION 'Currency mismatch: expected INR, got %', p_expected_currency;
  END IF;

  SELECT * INTO v_pay
  FROM public.payments
  WHERE provider_order_id = p_provider_order_id
    AND gateway = p_gateway
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record not found for % order %', p_gateway, p_provider_order_id;
  END IF;

  IF v_pay.status = 'captured' THEN
    RETURN;
  END IF;

  IF v_pay.status = 'refunded' THEN
    RAISE EXCEPTION 'Cannot finalize a % payment (%)', v_pay.status, p_provider_order_id;
  END IF;

  IF round(v_pay.amount_inr, 2) <> round(p_expected_amount_inr, 2) THEN
    RAISE EXCEPTION 'Amount mismatch: expected %, got %', v_pay.amount_inr, p_expected_amount_inr;
  END IF;

  -- Preserve verified payment evidence
  UPDATE public.payments
  SET
    provider_transaction_id = COALESCE(p_provider_transaction_id, provider_transaction_id),
    provider_checksum = COALESCE(p_provider_checksum, provider_checksum),
    method = COALESCE(p_method, method),
    status = 'captured',
    raw_webhook_payload = COALESCE(p_raw_payload, raw_webhook_payload)
  WHERE id = v_pay.id;

  IF v_pay.purpose = 'order_checkout' AND v_pay.checkout_group_id IS NOT NULL THEN
    -- Lock orders in this checkout group and check if any were already cancelled
    PERFORM 1 FROM public.orders WHERE checkout_group_id = v_pay.checkout_group_id FOR UPDATE;

    SELECT EXISTS (
      SELECT 1 FROM public.orders
      WHERE checkout_group_id = v_pay.checkout_group_id
        AND order_status = 'cancelled'
    ) INTO v_has_cancelled;

    IF v_has_cancelled THEN
      -- Late payment after cancellation: do NOT mark cancelled orders paid/confirmed; flag for admin refund
      FOR v_ord IN
        SELECT id, total_inr, refund_request_status
        FROM public.orders
        WHERE checkout_group_id = v_pay.checkout_group_id
          AND order_status = 'cancelled'
      LOOP
        IF v_ord.refund_request_status = 'none' THEN
          UPDATE public.orders
          SET
            refund_request_status = 'requested',
            refund_request_reason = 'Late payment captured after order cancellation — requires admin refund'
          WHERE id = v_ord.id;

          INSERT INTO public.refunds (order_id, payment_id, amount_inr, reason, status, initiated_by)
          VALUES (
            v_ord.id,
            v_pay.id,
            v_ord.total_inr,
            'Late payment captured after order cancellation',
            'requested',
            v_pay.user_id
          )
          ON CONFLICT DO NOTHING;
        END IF;
      END LOOP;
    ELSE
      UPDATE public.orders
      SET payment_status = 'paid',
          order_status = CASE WHEN order_status = 'pending' THEN 'confirmed' ELSE order_status END
      WHERE checkout_group_id = v_pay.checkout_group_id;

      DELETE FROM public.cart_items WHERE user_id = v_pay.user_id;
    END IF;
  END IF;

  IF v_pay.purpose = 'vendor_subscription' AND v_pay.subscription_id IS NOT NULL THEN
    UPDATE public.vendor_subscriptions
    SET
      status = 'paid_pending_approval',
      payment_id = v_pay.id,
      payment_reference = p_provider_transaction_id
    WHERE id = v_pay.subscription_id
      AND status IN ('pending_payment', 'not_requested');
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.finalize_gateway_payment(text, text, text, text, numeric, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_gateway_payment(text, text, text, text, numeric, text, text, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.fail_gateway_payment(
  p_gateway text,
  p_provider_order_id text,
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
  IF p_gateway NOT IN ('phonepe', 'paytm') THEN
    RAISE EXCEPTION 'Unsupported gateway: %', p_gateway;
  END IF;

  SELECT * INTO v_pay
  FROM public.payments
  WHERE provider_order_id = p_provider_order_id
    AND gateway = p_gateway
  FOR UPDATE;

  IF NOT FOUND OR v_pay.status IN ('captured', 'failed', 'refunded') THEN
    RETURN;
  END IF;

  UPDATE public.payments
  SET status = 'failed',
      raw_webhook_payload = COALESCE(p_raw_payload, raw_webhook_payload)
  WHERE id = v_pay.id;

  IF v_pay.purpose = 'order_checkout' AND v_pay.checkout_group_id IS NOT NULL THEN
    PERFORM 1 FROM public.orders WHERE checkout_group_id = v_pay.checkout_group_id FOR UPDATE;

    FOR v_oi IN
      SELECT oi.product_id, oi.quantity
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE o.checkout_group_id = v_pay.checkout_group_id
        AND o.order_status NOT IN ('cancelled', 'returned')
    LOOP
      UPDATE public.catalog_products
      SET stock_quantity = stock_quantity + v_oi.quantity
      WHERE id = v_oi.product_id;
    END LOOP;

    UPDATE public.orders
    SET payment_status = 'failed',
        order_status = 'cancelled',
        cancellation_reason = 'Payment failed or cancelled'
    WHERE checkout_group_id = v_pay.checkout_group_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.fail_gateway_payment(text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fail_gateway_payment(text, text, jsonb) TO service_role;

-- 6. Minimum Table Grants for catalog_products and product_reviews (protected by RLS + triggers)
GRANT SELECT ON TABLE public.catalog_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.catalog_products TO authenticated;

GRANT SELECT ON TABLE public.product_reviews TO anon, authenticated;
GRANT INSERT ON TABLE public.product_reviews TO authenticated;
