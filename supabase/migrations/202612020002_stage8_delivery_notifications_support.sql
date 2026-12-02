-- Stage 8: Delivery Management, Idempotent Notifications & Customer Support System
-- Fully idempotent & preserves all Stage 4, 5, 6, 7 tables, policies, and payment logic.

-- 1. Extend orders.order_status for full Stage 8 delivery lifecycle
DO $$
DECLARE
  c_name text;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.orders'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%order_status%';
  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT %I', c_name);
  END IF;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_order_status_check
  CHECK (
    order_status IN (
      'pending',
      'confirmed',
      'processing',
      'packed',
      'ready_for_dispatch',
      'shipped',
      'out_for_delivery',
      'delivered',
      'delivery_failed',
      'cancelled',
      'returned'
    )
  );

-- 2. Deliveries & Timestamped Delivery History
CREATE TABLE IF NOT EXISTS public.deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_mode text NOT NULL DEFAULT 'self_delivery' CHECK (delivery_mode IN ('self_delivery', 'delivery_partner')),
  partner_name text,
  tracking_number text,
  driver_name text,
  driver_phone text,
  estimated_delivery_at timestamptz,
  delivered_at timestamptz,
  delivery_notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_deliveries_updated_at ON public.deliveries;
CREATE TRIGGER trg_deliveries_updated_at
  BEFORE UPDATE ON public.deliveries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers, own vendors, and admins can view deliveries" ON public.deliveries;
CREATE POLICY "Customers, own vendors, and admins can view deliveries"
  ON public.deliveries FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = deliveries.order_id
        AND (
          o.customer_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.shops s
            WHERE s.vendor_id = auth.uid()
              AND s.approval_status = 'approved'
              AND (s.id::text = o.vendor_id OR s.slug = o.vendor_id)
          )
        )
    )
  );

GRANT SELECT ON TABLE public.deliveries TO authenticated;

CREATE TABLE IF NOT EXISTS public.delivery_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  notes text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_delivery_history_order
  ON public.delivery_history(order_id, created_at ASC);

ALTER TABLE public.delivery_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers, own vendors, and admins can view delivery history" ON public.delivery_history;
CREATE POLICY "Customers, own vendors, and admins can view delivery history"
  ON public.delivery_history FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = delivery_history.order_id
        AND (
          o.customer_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.shops s
            WHERE s.vendor_id = auth.uid()
              AND s.approval_status = 'approved'
              AND (s.id::text = o.vendor_id OR s.slug = o.vendor_id)
          )
        )
    )
  );

GRANT SELECT ON TABLE public.delivery_history TO authenticated;

-- 3. Idempotent Notifications (dedup_key + mark_all_notifications_read)
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS dedup_key text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedup
  ON public.notifications(user_id, dedup_key)
  WHERE dedup_key IS NOT NULL;

GRANT SELECT, UPDATE ON TABLE public.notifications TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.notifications
  SET is_read = true
  WHERE user_id = auth.uid()
    AND is_read = false;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_all_notifications_read() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read() TO authenticated;

-- 4. Update Vendor Order & Delivery Status RPC (records delivery_history + idempotent notification)
DROP FUNCTION IF EXISTS public.vendor_update_order_status(uuid, text);
CREATE OR REPLACE FUNCTION public.vendor_update_order_status(
  p_order_id uuid,
  p_new_status text,
  p_delivery_mode text DEFAULT NULL,
  p_partner_name text DEFAULT NULL,
  p_tracking_number text DEFAULT NULL,
  p_notes text DEFAULT NULL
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

  IF p_new_status NOT IN (
    'confirmed',
    'processing',
    'packed',
    'ready_for_dispatch',
    'shipped',
    'out_for_delivery',
    'delivered',
    'delivery_failed',
    'returned'
  ) THEN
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

  IF v_ord.order_status IN ('cancelled') THEN
    RAISE EXCEPTION 'Cannot update a cancelled order';
  END IF;

  UPDATE public.orders
  SET order_status = p_new_status
  WHERE id = v_ord.id;

  INSERT INTO public.deliveries (
    order_id,
    delivery_mode,
    partner_name,
    tracking_number,
    delivery_notes,
    delivered_at
  )
  VALUES (
    v_ord.id,
    COALESCE(NULLIF(trim(p_delivery_mode), ''), 'self_delivery'),
    NULLIF(trim(p_partner_name), ''),
    NULLIF(trim(p_tracking_number), ''),
    NULLIF(trim(p_notes), ''),
    CASE WHEN p_new_status = 'delivered' THEN now() ELSE NULL END
  )
  ON CONFLICT (order_id) DO UPDATE
  SET
    delivery_mode = COALESCE(NULLIF(trim(p_delivery_mode), ''), deliveries.delivery_mode),
    partner_name = COALESCE(NULLIF(trim(p_partner_name), ''), deliveries.partner_name),
    tracking_number = COALESCE(NULLIF(trim(p_tracking_number), ''), deliveries.tracking_number),
    delivery_notes = COALESCE(NULLIF(trim(p_notes), ''), deliveries.delivery_notes),
    delivered_at = CASE WHEN p_new_status = 'delivered' THEN now() ELSE deliveries.delivered_at END;

  INSERT INTO public.delivery_history (order_id, status, notes, updated_by)
  VALUES (v_ord.id, p_new_status, NULLIF(trim(p_notes), ''), auth.uid());

  INSERT INTO public.notifications (user_id, title, message, type, link_url, dedup_key)
  VALUES (
    v_ord.customer_id,
    'Order ' || v_ord.order_number || ' Updated',
    'Your order from ' || v_ord.vendor_name || ' is now ' || replace(p_new_status, '_', ' ') || '.',
    'order',
    '/account/orders/' || v_ord.id::text,
    'order:' || v_ord.id::text || ':' || p_new_status
  )
  ON CONFLICT (user_id, dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.vendor_update_order_status(uuid, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_update_order_status(uuid, text, text, text, text, text) TO authenticated;

-- 5. Admin Delivery Management RPC
CREATE OR REPLACE FUNCTION public.admin_update_delivery(
  p_order_id uuid,
  p_new_status text,
  p_delivery_mode text DEFAULT 'delivery_partner',
  p_partner_name text DEFAULT NULL,
  p_tracking_number text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord record;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  SELECT * INTO v_ord FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  UPDATE public.orders SET order_status = p_new_status WHERE id = v_ord.id;

  INSERT INTO public.deliveries (order_id, delivery_mode, partner_name, tracking_number, delivery_notes, delivered_at)
  VALUES (
    v_ord.id,
    COALESCE(NULLIF(trim(p_delivery_mode), ''), 'delivery_partner'),
    NULLIF(trim(p_partner_name), ''),
    NULLIF(trim(p_tracking_number), ''),
    NULLIF(trim(p_notes), ''),
    CASE WHEN p_new_status = 'delivered' THEN now() ELSE NULL END
  )
  ON CONFLICT (order_id) DO UPDATE
  SET
    delivery_mode = COALESCE(NULLIF(trim(p_delivery_mode), ''), deliveries.delivery_mode),
    partner_name = COALESCE(NULLIF(trim(p_partner_name), ''), deliveries.partner_name),
    tracking_number = COALESCE(NULLIF(trim(p_tracking_number), ''), deliveries.tracking_number),
    delivery_notes = COALESCE(NULLIF(trim(p_notes), ''), deliveries.delivery_notes),
    delivered_at = CASE WHEN p_new_status = 'delivered' THEN now() ELSE deliveries.delivered_at END;

  INSERT INTO public.delivery_history (order_id, status, notes, updated_by)
  VALUES (v_ord.id, p_new_status, NULLIF(trim(p_notes), ''), auth.uid());

  INSERT INTO public.notifications (user_id, title, message, type, link_url, dedup_key)
  VALUES (
    v_ord.customer_id,
    'Delivery Update for ' || v_ord.order_number,
    'Delivery status updated to ' || replace(p_new_status, '_', ' ') || '.',
    'order',
    '/account/orders/' || v_ord.id::text,
    'order:' || v_ord.id::text || ':' || p_new_status
  )
  ON CONFLICT (user_id, dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_delivery(uuid, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_delivery(uuid, text, text, text, text, text) TO authenticated;

-- 6. Customer Support Tickets & Conversation Messages
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text UNIQUE NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  vendor_id text,
  category text NOT NULL CHECK (category IN ('order', 'payment', 'delivery', 'refund', 'account', 'other')),
  subject text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_for_customer', 'resolved', 'closed')),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_customer ON public.support_tickets(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_vendor ON public.support_tickets(vendor_id, status, created_at DESC);

DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Customers, relevant vendors, and admins can view support tickets" ON public.support_tickets;
CREATE POLICY "Customers, relevant vendors, and admins can view support tickets"
  ON public.support_tickets FOR SELECT
  USING (
    auth.uid() = customer_id
    OR public.is_admin()
    OR (
      vendor_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.shops s
        WHERE s.vendor_id = auth.uid()
          AND s.approval_status = 'approved'
          AND (s.id::text = support_tickets.vendor_id OR s.slug = support_tickets.vendor_id)
      )
    )
  );

GRANT SELECT ON TABLE public.support_tickets TO authenticated;

CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role text NOT NULL CHECK (sender_role IN ('customer', 'vendor', 'admin')),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket
  ON public.support_ticket_messages(ticket_id, created_at ASC);

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authorized users can view ticket messages" ON public.support_ticket_messages;
CREATE POLICY "Authorized users can view ticket messages"
  ON public.support_ticket_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = support_ticket_messages.ticket_id
        AND (
          t.customer_id = auth.uid()
          OR public.is_admin()
          OR (
            t.vendor_id IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM public.shops s
              WHERE s.vendor_id = auth.uid()
                AND s.approval_status = 'approved'
                AND (s.id::text = t.vendor_id OR s.slug = t.vendor_id)
            )
          )
        )
    )
  );

GRANT SELECT ON TABLE public.support_ticket_messages TO authenticated;

-- 7. Support Ticket RPCs
CREATE OR REPLACE FUNCTION public.create_support_ticket(
  p_category text,
  p_subject text,
  p_description text,
  p_order_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vendor_id text := NULL;
  v_ticket_id uuid;
  v_ticket_num text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_category NOT IN ('order', 'payment', 'delivery', 'refund', 'account', 'other') THEN
    RAISE EXCEPTION 'Invalid support category';
  END IF;

  IF length(trim(coalesce(p_subject, ''))) < 3 OR length(trim(coalesce(p_description, ''))) < 10 THEN
    RAISE EXCEPTION 'Subject and detailed description are required';
  END IF;

  IF p_order_id IS NOT NULL THEN
    SELECT vendor_id INTO v_vendor_id
    FROM public.orders
    WHERE id = p_order_id AND customer_id = auth.uid();

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked order not found for your account';
    END IF;
  END IF;

  v_ticket_num := 'TKT-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  INSERT INTO public.support_tickets (
    ticket_number,
    customer_id,
    order_id,
    vendor_id,
    category,
    subject,
    description,
    status
  )
  VALUES (
    v_ticket_num,
    auth.uid(),
    p_order_id,
    v_vendor_id,
    p_category,
    trim(p_subject),
    trim(p_description),
    'open'
  )
  RETURNING id INTO v_ticket_id;

  INSERT INTO public.support_ticket_messages (ticket_id, sender_id, sender_role, message)
  VALUES (v_ticket_id, auth.uid(), 'customer', trim(p_description));

  RETURN jsonb_build_object('ticket_id', v_ticket_id, 'ticket_number', v_ticket_num);
END;
$$;

REVOKE ALL ON FUNCTION public.create_support_ticket(text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_support_ticket(text, text, text, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reply_support_ticket(
  p_ticket_id uuid,
  p_message text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket record;
  v_role text;
  v_is_vendor boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF length(trim(coalesce(p_message, ''))) < 2 THEN
    RAISE EXCEPTION 'Reply message cannot be empty';
  END IF;

  SELECT * INTO v_ticket
  FROM public.support_tickets
  WHERE id = p_ticket_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support ticket not found';
  END IF;

  IF v_ticket.vendor_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.shops s
      WHERE s.vendor_id = auth.uid()
        AND s.approval_status = 'approved'
        AND (s.id::text = v_ticket.vendor_id OR s.slug = v_ticket.vendor_id)
    ) INTO v_is_vendor;
  END IF;

  IF public.is_admin() THEN
    v_role := 'admin';
  ELSIF v_is_vendor THEN
    v_role := 'vendor';
  ELSIF v_ticket.customer_id = auth.uid() THEN
    v_role := 'customer';
  ELSE
    RAISE EXCEPTION 'Unauthorized to reply to this ticket';
  END IF;

  INSERT INTO public.support_ticket_messages (ticket_id, sender_id, sender_role, message)
  VALUES (v_ticket.id, auth.uid(), v_role, trim(p_message));

  IF v_role = 'customer' THEN
    UPDATE public.support_tickets
    SET status = CASE WHEN status = 'waiting_for_customer' THEN 'in_progress' ELSE status END
    WHERE id = v_ticket.id;
  ELSE
    UPDATE public.support_tickets
    SET status = CASE WHEN status = 'open' THEN 'in_progress' ELSE status END
    WHERE id = v_ticket.id;

    INSERT INTO public.notifications (user_id, title, message, type, link_url)
    VALUES (
      v_ticket.customer_id,
      'Support Reply: ' || v_ticket.ticket_number,
      'You received a new reply on your support ticket "' || v_ticket.subject || '".',
      'support',
      '/account/support'
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.reply_support_ticket(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reply_support_ticket(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_support_ticket(
  p_ticket_id uuid,
  p_status text,
  p_assigned_to uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  IF p_status NOT IN ('open', 'in_progress', 'waiting_for_customer', 'resolved', 'closed') THEN
    RAISE EXCEPTION 'Invalid ticket status';
  END IF;

  UPDATE public.support_tickets
  SET
    status = p_status,
    assigned_to = COALESCE(p_assigned_to, assigned_to)
  WHERE id = p_ticket_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support ticket not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_support_ticket(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_support_ticket(uuid, text, uuid) TO authenticated;
