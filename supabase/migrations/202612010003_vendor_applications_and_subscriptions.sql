-- Stage 6: Vendor Applications, Admin Approval, Shop Onboarding & Optional ₹999/yr Subscription
-- Fully idempotent & preserves all Stage 4 & Stage 5 security policies

-- 1. Notifications Table (used for application & subscription status updates)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'system',
  link_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can mark own notifications read" ON public.notifications;
CREATE POLICY "Users can mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.protect_notification_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '');
BEGIN
  IF (
    NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.message IS DISTINCT FROM OLD.message
    OR NEW.type IS DISTINCT FROM OLD.type
    OR NEW.link_url IS DISTINCT FROM OLD.link_url
    OR NEW.created_at IS DISTINCT FROM OLD.created_at
  ) THEN
    IF jwt_role <> 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized modification of protected notification fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_protect_fields ON public.notifications;
CREATE TRIGGER trg_notifications_protect_fields
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_notification_fields();

-- 2. Vendor Applications Table (NO payment required)
CREATE TABLE IF NOT EXISTS public.vendor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  proposed_shop_name text NOT NULL,
  shop_description text NOT NULL,
  category_slug text NOT NULL,
  shop_address text NOT NULL,
  city text NOT NULL,
  pin_code text NOT NULL CHECK (pin_code ~ '^[1-9][0-9]{5}$'),
  business_details text,
  gst_or_pan text,
  supporting_document_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vendor_apps_one_active
  ON public.vendor_applications(applicant_id)
  WHERE status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS idx_vendor_apps_status
  ON public.vendor_applications(status, submitted_at DESC);

DROP TRIGGER IF EXISTS trg_vendor_apps_updated_at ON public.vendor_applications;
CREATE TRIGGER trg_vendor_apps_updated_at
  BEFORE UPDATE ON public.vendor_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Applicants can view own vendor applications" ON public.vendor_applications;
CREATE POLICY "Applicants can view own vendor applications"
  ON public.vendor_applications FOR SELECT
  USING (auth.uid() = applicant_id OR public.is_admin());

DROP POLICY IF EXISTS "Customers can submit pending vendor application" ON public.vendor_applications;
CREATE POLICY "Customers can submit pending vendor application"
  ON public.vendor_applications FOR INSERT
  WITH CHECK (
    auth.uid() = applicant_id
    AND status = 'pending'
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
  );

DROP POLICY IF EXISTS "Admins can update vendor applications" ON public.vendor_applications;
CREATE POLICY "Admins can update vendor applications"
  ON public.vendor_applications FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Shops Table (Created ONLY upon Admin approval)
CREATE TABLE IF NOT EXISTS public.shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.vendor_applications(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  category_slug text NOT NULL,
  logo_url text,
  banner_url text,
  address text NOT NULL,
  city text NOT NULL,
  pin_code text NOT NULL CHECK (pin_code ~ '^[1-9][0-9]{5}$'),
  contact_phone text,
  contact_email text,
  supports_self_delivery boolean NOT NULL DEFAULT true,
  supports_delivery_partner boolean NOT NULL DEFAULT true,
  approval_status text NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('approved', 'suspended')),
  onboarding_completed boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shops_public
  ON public.shops(approval_status, is_active, category_slug);

DROP TRIGGER IF EXISTS trg_shops_updated_at ON public.shops;
CREATE TRIGGER trg_shops_updated_at
  BEFORE UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Prevent vendors from altering protected shop columns (vendor_id, application_id, approval_status)
CREATE OR REPLACE FUNCTION public.protect_shop_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role', '');
BEGIN
  IF (
    NEW.vendor_id IS DISTINCT FROM OLD.vendor_id
    OR NEW.application_id IS DISTINCT FROM OLD.application_id
    OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
  ) THEN
    IF jwt_role <> 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized modification of protected shop fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_shops_protect_admin_fields ON public.shops;
CREATE TRIGGER trg_shops_protect_admin_fields
  BEFORE UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_shop_admin_fields();

ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public and owners can view shops" ON public.shops;
CREATE POLICY "Public and owners can view shops"
  ON public.shops FOR SELECT
  USING (
    (is_active = true AND approval_status = 'approved')
    OR auth.uid() = vendor_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Approved vendors can update own shop onboarding" ON public.shops;
CREATE POLICY "Approved vendors can update own shop onboarding"
  ON public.shops FOR UPDATE
  USING ((auth.uid() = vendor_id AND approval_status = 'approved') OR public.is_admin())
  WITH CHECK ((auth.uid() = vendor_id AND approval_status = 'approved') OR public.is_admin());

-- 4. Optional Vendor Subscriptions Table (Independent of vendor application status)
CREATE TABLE IF NOT EXISTS public.vendor_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE RESTRICT,
  plan_name text NOT NULL DEFAULT 'LOCAL MARKET Optional Annual Plan',
  amount_inr numeric(10,2) NOT NULL DEFAULT 999.00 CHECK (amount_inr = 999.00),
  status text NOT NULL DEFAULT 'not_requested' CHECK (
    status IN (
      'not_requested',
      'pending_payment',
      'paid_pending_approval',
      'active',
      'rejected',
      'expired',
      'cancelled'
    )
  ),
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  payment_reference text,
  starts_at timestamptz,
  ends_at timestamptz,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vendor_subs_one_open
  ON public.vendor_subscriptions(vendor_id)
  WHERE status IN ('not_requested', 'pending_payment', 'paid_pending_approval', 'active');

CREATE INDEX IF NOT EXISTS idx_vendor_subs_status_ends
  ON public.vendor_subscriptions(vendor_id, status, ends_at);

DROP TRIGGER IF EXISTS trg_vendor_subs_updated_at ON public.vendor_subscriptions;
CREATE TRIGGER trg_vendor_subs_updated_at
  BEFORE UPDATE ON public.vendor_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.vendor_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Vendors can view own subscriptions" ON public.vendor_subscriptions;
CREATE POLICY "Vendors can view own subscriptions"
  ON public.vendor_subscriptions FOR SELECT
  USING (auth.uid() = vendor_id OR public.is_admin());

-- 5. Helper: Check if current user is an approved vendor
CREATE OR REPLACE FUNCTION public.is_approved_vendor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shops s
    JOIN public.profiles p ON p.id = s.vendor_id
    WHERE s.vendor_id = auth.uid()
      AND s.approval_status = 'approved'
      AND p.is_active = true
      AND p.role IN ('vendor', 'admin')
  );
$$;

-- 6. Admin RPC: Approve or Reject Vendor Application
CREATE OR REPLACE FUNCTION public.review_vendor_application(
  p_application_id uuid,
  p_decision text,
  p_rejection_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app record;
  v_base_slug text;
  v_slug text;
  v_shop_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected';
  END IF;

  SELECT * INTO v_app
  FROM public.vendor_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vendor application not found';
  END IF;

  IF v_app.status <> 'pending' THEN
    RAISE EXCEPTION 'Application has already been reviewed (status: %)', v_app.status;
  END IF;

  IF p_decision = 'rejected' THEN
    IF p_rejection_reason IS NULL OR trim(p_rejection_reason) = '' THEN
      RAISE EXCEPTION 'Rejection reason is required';
    END IF;

    UPDATE public.vendor_applications
    SET
      status = 'rejected',
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      rejection_reason = trim(p_rejection_reason)
    WHERE id = v_app.id;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
      v_app.applicant_id,
      'Vendor Application Rejected',
      'Your vendor application for "' || v_app.proposed_shop_name || '" was not approved. Reason: ' || trim(p_rejection_reason),
      'vendor_application',
      '/vendor/application-status'
    );

    RETURN jsonb_build_object('status', 'rejected', 'application_id', v_app.id);
  END IF;

  -- Approved: Update application, promote role (unless already admin), create shop & optional subscription record
  UPDATE public.vendor_applications
  SET
    status = 'approved',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    rejection_reason = NULL
  WHERE id = v_app.id;

  UPDATE public.profiles
  SET role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'vendor' END
  WHERE id = v_app.applicant_id;

  v_base_slug := regexp_replace(lower(trim(v_app.proposed_shop_name)), '[^a-z0-9]+', '-', 'g');
  v_base_slug := trim(both '-' FROM v_base_slug);
  IF v_base_slug = '' THEN
    v_base_slug := 'local-shop';
  END IF;
  v_slug := v_base_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5);

  INSERT INTO public.shops (
    vendor_id,
    application_id,
    name,
    slug,
    description,
    category_slug,
    address,
    city,
    pin_code,
    contact_phone,
    contact_email,
    approval_status,
    onboarding_completed,
    is_active
  )
  VALUES (
    v_app.applicant_id,
    v_app.id,
    v_app.proposed_shop_name,
    v_slug,
    v_app.shop_description,
    v_app.category_slug,
    v_app.shop_address,
    v_app.city,
    v_app.pin_code,
    v_app.phone,
    v_app.email,
    'approved',
    false,
    false
  )
  ON CONFLICT (vendor_id) DO UPDATE
  SET
    application_id = EXCLUDED.application_id,
    approval_status = 'approved'
  RETURNING id INTO v_shop_id;

  -- Create initial optional subscription record in 'not_requested' state
  INSERT INTO public.vendor_subscriptions (vendor_id, shop_id, status)
  VALUES (v_app.applicant_id, v_shop_id, 'not_requested')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    v_app.applicant_id,
    'Vendor Application Approved!',
    'Congratulations! Your shop "' || v_app.proposed_shop_name || '" has been approved. Complete your shop onboarding to get started.',
    'vendor_application',
    '/vendor/onboarding'
  );

  RETURN jsonb_build_object('status', 'approved', 'application_id', v_app.id, 'shop_id', v_shop_id);
END;
$$;

-- 7. Approved Vendor RPC: Request Optional ₹999/yr Subscription
CREATE OR REPLACE FUNCTION public.request_optional_subscription()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_shop record;
  v_sub record;
  v_sub_id uuid;
BEGIN
  IF NOT public.is_approved_vendor() THEN
    RAISE EXCEPTION 'Only approved vendors can request a vendor subscription';
  END IF;

  SELECT * INTO v_shop
  FROM public.shops
  WHERE vendor_id = auth.uid() AND approval_status = 'approved';

  SELECT * INTO v_sub
  FROM public.vendor_subscriptions
  WHERE vendor_id = auth.uid()
    AND status IN ('not_requested', 'pending_payment', 'paid_pending_approval', 'active')
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    IF v_sub.status IN ('paid_pending_approval', 'active') THEN
      RETURN jsonb_build_object('subscription_id', v_sub.id, 'status', v_sub.status);
    END IF;

    UPDATE public.vendor_subscriptions
    SET status = 'pending_payment'
    WHERE id = v_sub.id;

    RETURN jsonb_build_object('subscription_id', v_sub.id, 'status', 'pending_payment');
  END IF;

  INSERT INTO public.vendor_subscriptions (vendor_id, shop_id, status, amount_inr)
  VALUES (auth.uid(), v_shop.id, 'pending_payment', 999.00)
  RETURNING id INTO v_sub_id;

  RETURN jsonb_build_object('subscription_id', v_sub_id, 'status', 'pending_payment');
END;
$$;

-- 8. Approved Vendor RPC: Cancel Optional Subscription
CREATE OR REPLACE FUNCTION public.cancel_vendor_subscription(p_subscription_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub record;
BEGIN
  SELECT * INTO v_sub
  FROM public.vendor_subscriptions
  WHERE id = p_subscription_id AND vendor_id = auth.uid()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription record not found';
  END IF;

  IF v_sub.status NOT IN ('not_requested', 'pending_payment', 'active') THEN
    RAISE EXCEPTION 'Subscription cannot be cancelled in status: %', v_sub.status;
  END IF;

  UPDATE public.vendor_subscriptions
  SET status = 'cancelled'
  WHERE id = v_sub.id;
END;
$$;

-- 9. Admin RPC: Approve or Reject Paid Subscription (Starts 12-month clock ONLY on approval)
CREATE OR REPLACE FUNCTION public.review_vendor_subscription(
  p_subscription_id uuid,
  p_decision text,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub record;
  v_start timestamptz := now();
  v_end timestamptz := now() + interval '12 months';
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  IF p_decision NOT IN ('active', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be active or rejected';
  END IF;

  SELECT * INTO v_sub
  FROM public.vendor_subscriptions
  WHERE id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Subscription not found';
  END IF;

  IF v_sub.status <> 'paid_pending_approval' THEN
    RAISE EXCEPTION 'Subscription must be paid_pending_approval before admin review (current: %)', v_sub.status;
  END IF;

  IF p_decision = 'rejected' THEN
    UPDATE public.vendor_subscriptions
    SET
      status = 'rejected',
      approved_by = auth.uid(),
      approved_at = now(),
      admin_notes = p_admin_notes
    WHERE id = v_sub.id;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
      v_sub.vendor_id,
      'Subscription Review Update',
      'Your optional ₹999/year subscription was not approved. ' || coalesce(p_admin_notes, ''),
      'subscription',
      '/vendor/subscription'
    );

    RETURN jsonb_build_object('status', 'rejected', 'subscription_id', v_sub.id);
  END IF;

  UPDATE public.vendor_subscriptions
  SET
    status = 'active',
    starts_at = v_start,
    ends_at = v_end,
    approved_by = auth.uid(),
    approved_at = now(),
    admin_notes = p_admin_notes
  WHERE id = v_sub.id;

  INSERT INTO public.notifications (user_id, title, message, type, link_url)
  VALUES (
    v_sub.vendor_id,
    'Annual Subscription Activated!',
    'Your optional ₹999/year plan is now active for 12 months.',
    'subscription',
    '/vendor/subscription'
  );

  RETURN jsonb_build_object(
    'status', 'active',
    'subscription_id', v_sub.id,
    'starts_at', v_start,
    'ends_at', v_end
  );
END;
$$;

-- 10. Storage Buckets for Supporting Documents & Shop Assets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vendor-documents',
  'vendor-documents',
  false,
  5242880, -- 5 MB
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'shop-assets',
  'shop-assets',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Applicants and admins can view vendor documents" ON storage.objects;
CREATE POLICY "Applicants and admins can view vendor documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'vendor-documents'
    AND (
      (auth.role() = 'authenticated' AND (storage.foldername(name))[1] = auth.uid()::text)
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Applicants can upload own vendor documents" ON storage.objects;
CREATE POLICY "Applicants can upload own vendor documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'vendor-documents'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Public can view shop assets" ON storage.objects;
CREATE POLICY "Public can view shop assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'shop-assets');

DROP POLICY IF EXISTS "Approved vendors can upload shop assets" ON storage.objects;
CREATE POLICY "Approved vendors can upload shop assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'shop-assets'
    AND public.is_approved_vendor()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Approved vendors can update shop assets" ON storage.objects;
CREATE POLICY "Approved vendors can update shop assets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'shop-assets'
    AND public.is_approved_vendor()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 11. Link Optional Subscription Payments (without activating before Admin approval)
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS subscription_id uuid REFERENCES public.vendor_subscriptions(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.finalize_subscription_payment(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_razorpay_signature text,
  p_method text DEFAULT 'razorpay'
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
    RAISE EXCEPTION 'Payment record not found';
  END IF;

  IF v_pay.status = 'captured' THEN
    RETURN;
  END IF;

  UPDATE public.payments
  SET
    razorpay_payment_id = COALESCE(p_razorpay_payment_id, razorpay_payment_id),
    razorpay_signature = COALESCE(p_razorpay_signature, razorpay_signature),
    method = COALESCE(p_method, method),
    status = 'captured'
  WHERE id = v_pay.id;

  IF v_pay.subscription_id IS NOT NULL THEN
    -- Move to paid_pending_approval ONLY (12-month clock starts ONLY on Admin approval)
    UPDATE public.vendor_subscriptions
    SET
      status = 'paid_pending_approval',
      payment_id = v_pay.id,
      payment_reference = p_razorpay_payment_id
    WHERE id = v_pay.subscription_id
      AND status IN ('pending_payment', 'not_requested');
  END IF;
END;
$$;

-- 12. Explicit Function Execution Privileges
REVOKE ALL ON FUNCTION public.finalize_subscription_payment(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_subscription_payment(text, text, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.review_vendor_application(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_application(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.request_optional_subscription() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_optional_subscription() TO authenticated;

REVOKE ALL ON FUNCTION public.cancel_vendor_subscription(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_vendor_subscription(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.review_vendor_subscription(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_vendor_subscription(uuid, text, text) TO authenticated;

-- 13. Minimum Table Grants for public.shops (protected by RLS + protect_shop_admin_fields)
GRANT SELECT ON TABLE public.shops TO anon, authenticated;
GRANT UPDATE ON TABLE public.shops TO authenticated;
