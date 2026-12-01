# SECURITY_PLAN.md — LOCAL MARKET

## 1. Core Security Mandate
LOCAL MARKET handles multi-vendor financial transactions, user PII, and role-based business operations. Security is enforced **at the database and server-edge layers**, never solely in the React UI.

---

## 2. Secret & Key Management
| Secret / Key | Where Stored | Exposure Policy |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Frontend `.env` / EdgeOne Env | Public (safe) |
| `VITE_SUPABASE_ANON_KEY` | Frontend `.env` / EdgeOne Env | Public (safe when RLS is enforced) |
| `VITE_RAZORPAY_KEY_ID` | Frontend `.env` / EdgeOne Env | Public (safe; used by Checkout modal) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge Function Secrets only | **STRICTLY SECRET** — never in frontend or Git |
| `RAZORPAY_KEY_SECRET` | Supabase Edge Function Secrets only | **STRICTLY SECRET** — never in frontend or Git |
| `RAZORPAY_WEBHOOK_SECRET` | Supabase Edge Function Secrets only | **STRICTLY SECRET** — never in frontend or Git |

- `.env`, `.env.local`, and `.env.production` must be listed in `.gitignore`.

---

## 3. Authentication & Authorization
- **Real Authentication Only:** All auth flows use **Supabase Auth** (email/password with JWT verification). No hardcoded demo tokens or client-side auth bypasses.
- **Admin Role Protection (Anti-Escalation):**
  - User roles (`customer`, `vendor`, `admin`) live in `public.profiles.role`.
  - The `auth.users` signup trigger **always forces `role = 'customer'`**, ignoring any client-supplied `raw_user_meta_data`.
  - A `BEFORE UPDATE` trigger on `profiles` blocks any change to `role` or `is_active` unless executed by `service_role` or an already-verified `admin` (`SECURITY DEFINER` `is_admin()` check).
  - Initial `admin` accounts are provisioned strictly via SQL migration or Supabase `service_role`, never via public registration.
- **Vendor Gatekeeping:**
  - A vendor cannot publish products or receive orders unless `shops.approval_status = 'approved'`, `shops.is_active = true`, and an active `vendor_subscriptions` record exists (`status = 'active' AND ends_at > now()`).

---

## 4. Database-Level Security (PostgreSQL RLS & Storage)
- **RLS Enabled on Every Table:** No table in `public` schema is left without RLS.
- **Strict Vendor Data Isolation:**
  - *Shops & Products (Public Reads):* Public `SELECT` requires `shops.approval_status = 'approved' AND shops.is_active = true` AND an active `vendor_subscriptions` row (`ends_at > now()`), automatically hiding expired shops at query time.
  - *Products (Writes):* `INSERT/UPDATE/DELETE` allowed only if `EXISTS (SELECT 1 FROM shops WHERE id = products.shop_id AND vendor_id = auth.uid())`.
  - *Orders & Order Items:* Vendors can `SELECT` only where `orders.shop_id` belongs to `auth.uid()` (and `order_items` joined via `orders.id`). Vendors update `order_status` and `deliveries` via a controlled RPC/trigger so financial columns (`total_inr`, `payment_status`, `customer_id`, `shop_id`) are immutable to vendors.
  - *Coupons:* Vendors can CRUD only coupons where `shop_id` belongs to their shop (`shop_id IS NOT NULL`); `shop_id IS NULL` (platform coupons) is restricted to `admin`.
  - *Profiles Privacy:* Users can read/update only their own `profiles` row; public review author names are exposed via a minimal projection/view without leaking `email` or `phone`.
- **Secure Image Upload Policies (Supabase Storage):**
  - `shop-assets` and `product-images` buckets enforce:
    - **Path Ownership:** `(storage.foldername(name))[1] = auth.uid()::text` for `INSERT/UPDATE/DELETE` (prevents overwriting another vendor's media).
    - **Allowed MIME Types:** Strictly `image/jpeg`, `image/png`, `image/webp` (`image/svg+xml` is explicitly blocked to prevent stored XSS).
    - **File Size Limits:** Max **2 MB** for product images/shop logos; max **5 MB** for shop banners.

---

## 5. Payment & Checkout Integrity (Razorpay)
- **Server-Side Price & Stock Validation:** The frontend never dictates final order totals or subscription prices. Both `create-razorpay-order` and `place-cod-order` execute an atomic PostgreSQL RPC that verifies shop approval & active subscription, computes prices from `products.price_inr`, validates coupon rules/limits, and decrements `products.stock_quantity` atomically (`WHERE stock_quantity >= qty`).
- **Cryptographic Signature Verification:**
  - Client callback verification in `verify-razorpay-payment` checks `payments.user_id = auth.uid()`, verifies `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET) === razorpay_signature` using constant-time comparison, and confirms `amount` & `currency` match.
  - Webhook verification in `razorpay-webhook` validates `X-Razorpay-Signature` against the raw request body using `RAZORPAY_WEBHOOK_SECRET`.
- **Duplicate-Event Handling & Idempotency:**
  - `razorpay-webhook` extracts `x-razorpay-event-id` and inserts into `payment_webhook_events (event_id)` (`UNIQUE`). Duplicate deliveries hit the unique constraint and return `200 OK` immediately without re-processing.
  - `verify-razorpay-payment` and `razorpay-webhook` call the same idempotent DB transition so concurrent firing never double-activates a subscription or double-confirms an order.
  - On `payment.failed` or abandoned pending payment timeout, reserved stock is automatically restored.
- **Per-Vendor Partial Refunds:** In multi-vendor checkouts, `admin-process-refund` issues partial Razorpay refunds up to the cancelled/returned vendor order's `total_inr` and logs the result in `refunds`.

---

## 6. Application & API Hardening
- **XSS & Injection Prevention:** React's default escaping is preserved; no `dangerouslySetInnerHTML` for user-submitted reviews, shop descriptions, or support tickets. All DB queries use parameterized PostgREST/Supabase SDK calls.
- **Input Validation:** Strict TypeScript + schema validation on both frontend forms and Edge Function JSON payloads.
- **CORS:** Supabase Edge Functions restrict `Access-Control-Allow-Origin` to the configured EdgeOne Pages production domain and local dev origin.
- **Rate Limiting & Abuse Prevention:** Leverage Supabase Auth rate limits on signup/login and validate coupon usage limits atomically in the database.
