# DATABASE_DESIGN.md — LOCAL MARKET

## 1. Design Principles
- **Engine:** Supabase PostgreSQL 15+.
- **Primary Keys:** `uuid` (`gen_random_uuid()`).
- **Timestamps:** `timestamptz` with automatic `updated_at` trigger.
- **Monetary Values:** Stored in **INR (`numeric(10, 2)`)** or integer paise where appropriate; all totals computed/verified server-side.
- **Security:** Every table has **Row-Level Security (RLS) enabled** with explicit `SELECT`, `INSERT`, `UPDATE`, `DELETE` policies.

---

## 2. Entity-Relationship Overview

```text
auth.users (Supabase)
   └── 1:1 ──▶ profiles (role: customer | vendor | admin)
                  ├── 1:N ──▶ addresses
                  ├── 1:N ──▶ notifications
                  ├── 1:N ──▶ support_tickets
                  ├── 1:N ──▶ cart_items ──▶ products
                  ├── 1:N ──▶ wishlist_items ──▶ products
                  ├── 1:1 ──▶ shops (vendor_id)
                  │              ├── 1:N ──▶ vendor_subscriptions ──▶ payments
                  │              ├── 1:N ──▶ products ──▶ categories
                  │              ├── 1:N ──▶ coupons
                  │              └── 1:N ──▶ orders
                  └── 1:N ──▶ orders (customer_id)
                                 ├── 1:N ──▶ order_items ──▶ products
                                 ├── 1:1 ──▶ deliveries
                                 └── 1:N ──▶ payments
```

---

## 3. Core Tables & Columns

### 3.1 Users & Profiles
- **`profiles`**
  - `id` (`uuid`, PK, FK → `auth.users.id` ON DELETE CASCADE)
  - `full_name` (`text`, NOT NULL)
  - `email` (`text`, UNIQUE, NOT NULL)
  - `phone` (`text`)
  - `avatar_url` (`text`)
  - `role` (`text`, CHECK IN `('customer', 'vendor', 'admin')`, DEFAULT `'customer'`)
  - `is_active` (`boolean`, DEFAULT `true`)
  - `created_at`, `updated_at` (`timestamptz`)

- **`addresses`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id` ON DELETE CASCADE)
  - `label` (`text`, e.g., Home, Work)
  - `recipient_name`, `phone`, `line1`, `line2`, `city`, `state`, `postal_code` (`text`)
  - `is_default` (`boolean`, DEFAULT `false`)
  - `created_at`, `updated_at`

### 3.2 Shops & Vendor Subscriptions
- **`shops`**
  - `id` (`uuid`, PK)
  - `vendor_id` (`uuid`, UNIQUE, FK → `profiles.id` ON DELETE CASCADE)
  - `name` (`text`, NOT NULL)
  - `slug` (`text`, UNIQUE, NOT NULL)
  - `description` (`text`)
  - `category_id` (`uuid`, FK → `categories.id`)
  - `logo_url`, `banner_url` (`text`)
  - `city`, `state`, `address` (`text`)
  - `contact_phone`, `contact_email` (`text`)
  - `supports_self_delivery` (`boolean`, DEFAULT `true`)
  - `supports_delivery_partner` (`boolean`, DEFAULT `true`)
  - `approval_status` (`text`, CHECK IN `('pending_payment', 'pending_approval', 'approved', 'rejected', 'suspended')`, DEFAULT `'pending_payment'`)
  - `is_active` (`boolean`, DEFAULT `false`)
  - `rating_avg` (`numeric(3,2)`, DEFAULT `0`)
  - `rating_count` (`integer`, DEFAULT `0`)
  - `created_at`, `updated_at`

- **`vendor_subscriptions`**
  - `id` (`uuid`, PK)
  - `vendor_id` (`uuid`, FK → `profiles.id` ON DELETE RESTRICT)
  - `shop_id` (`uuid`, FK → `shops.id` ON DELETE RESTRICT)
  - `plan_name` (`text`, DEFAULT `'Annual Vendor Plan'`)
  - `amount_inr` (`numeric(10,2)`, NOT NULL, DEFAULT `999.00`, CHECK `amount_inr = 999.00`)
  - `payment_id` (`uuid`, FK → `payments.id` ON DELETE RESTRICT)
  - `status` (`text`, CHECK IN `('pending', 'paid_pending_approval', 'active', 'expired', 'cancelled')`)
  - `starts_at` (`timestamptz`) — set upon Admin approval (or renewal)
  - `ends_at` (`timestamptz`) — `starts_at + interval '12 months'` (renewals extend `GREATEST(current_ends_at, now()) + interval '12 months'`)
  - `created_at`, `updated_at`

### 3.3 Catalog & Categories
- **`categories`**
  - `id` (`uuid`, PK)
  - `name` (`text`, UNIQUE, NOT NULL)
  - `slug` (`text`, UNIQUE, NOT NULL)
  - `icon_name` (`text`)
  - `image_url` (`text`)
  - `created_at`

- **`products`**
  - `id` (`uuid`, PK)
  - `shop_id` (`uuid`, FK → `shops.id` ON DELETE CASCADE)
  - `category_id` (`uuid`, FK → `categories.id`)
  - `name` (`text`, NOT NULL)
  - `slug` (`text`, NOT NULL) — unique per `shop_id`
  - `description` (`text`)
  - `price_inr` (`numeric(10,2)`, NOT NULL, CHECK `price_inr > 0`)
  - `compare_at_price_inr` (`numeric(10,2)`)
  - `stock_quantity` (`integer`, NOT NULL, DEFAULT `0`, CHECK `stock_quantity >= 0`)
  - `sku` (`text`)
  - `images` (`jsonb`, DEFAULT `'[]'::jsonb`) — array of Storage URLs
  - `is_published` (`boolean`, DEFAULT `true`)
  - `rating_avg` (`numeric(3,2)`, DEFAULT `0`)
  - `rating_count` (`integer`, DEFAULT `0`)
  - `created_at`, `updated_at`

### 3.4 Cart, Wishlist & Coupons
- **`cart_items`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id` ON DELETE CASCADE)
  - `product_id` (`uuid`, FK → `products.id` ON DELETE CASCADE)
  - `quantity` (`integer`, NOT NULL, CHECK `quantity > 0`)
  - `created_at`, `updated_at`
  - UNIQUE `(user_id, product_id)`

- **`wishlist_items`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id` ON DELETE CASCADE)
  - `product_id` (`uuid`, FK → `products.id` ON DELETE CASCADE)
  - `created_at`
  - UNIQUE `(user_id, product_id)`

- **`coupons`**
  - `id` (`uuid`, PK)
  - `shop_id` (`uuid`, NULLABLE, FK → `shops.id`) — `NULL` = platform-wide admin coupon; non-null = vendor-specific coupon
  - `code` (`text`, UNIQUE, NOT NULL)
  - `discount_type` (`text`, CHECK IN `('percentage', 'flat')`)
  - `discount_value` (`numeric(10,2)`, NOT NULL)
  - `min_order_inr` (`numeric(10,2)`, DEFAULT `0`)
  - `max_discount_inr` (`numeric(10,2)`)
  - `usage_limit` (`integer`)
  - `used_count` (`integer`, DEFAULT `0`)
  - `valid_from`, `valid_until` (`timestamptz`)
  - `is_active` (`boolean`, DEFAULT `true`)
  - `created_at`

### 3.5 Orders, Deliveries & Payments
- **`orders`** (One record per vendor per checkout so vendor isolation is absolute)
  - `id` (`uuid`, PK)
  - `order_number` (`text`, UNIQUE, NOT NULL)
  - `checkout_group_id` (`uuid`, NOT NULL) — groups multi-vendor orders placed in one checkout
  - `customer_id` (`uuid`, FK → `profiles.id` ON DELETE RESTRICT)
  - `shop_id` (`uuid`, FK → `shops.id` ON DELETE RESTRICT)
  - `shipping_address` (`jsonb`, NOT NULL) — immutable snapshot at order time
  - `subtotal_inr`, `discount_inr`, `delivery_fee_inr`, `total_inr` (`numeric(10,2)`, CHECK `>= 0`)
  - `coupon_code` (`text`)
  - `payment_method` (`text`, CHECK IN `('razorpay', 'cod')`)
  - `payment_status` (`text`, CHECK IN `('pending', 'paid', 'failed', 'refunded')`)
  - `order_status` (`text`, CHECK IN `('pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned')`)
  - `created_at`, `updated_at`

- **`order_items`**
  - `id` (`uuid`, PK)
  - `order_id` (`uuid`, FK → `orders.id` ON DELETE CASCADE)
  - `product_id` (`uuid`, FK → `products.id` ON DELETE RESTRICT)
  - `product_name` (`text`, NOT NULL) — snapshot
  - `product_image` (`text`) — snapshot
  - `unit_price_inr` (`numeric(10,2)`, NOT NULL, CHECK `unit_price_inr > 0`)
  - `quantity` (`integer`, NOT NULL, CHECK `quantity > 0`)
  - `line_total_inr` (`numeric(10,2)`, NOT NULL, CHECK `line_total_inr >= 0`)

- **`deliveries`**
  - `id` (`uuid`, PK)
  - `order_id` (`uuid`, UNIQUE, FK → `orders.id` ON DELETE CASCADE)
  - `delivery_mode` (`text`, CHECK IN `('self_delivery', 'delivery_partner')`)
  - `partner_name` (`text`) — e.g., Delhivery, Dunzo, Shadowfax, or `"Vendor Self-Delivery"`
  - `tracking_number` (`text`)
  - `driver_name`, `driver_phone` (`text`)
  - `estimated_delivery_at`, `delivered_at` (`timestamptz`)
  - `delivery_notes` (`text`)
  - `updated_at`

- **`payments`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id` ON DELETE RESTRICT)
  - `purpose` (`text`, CHECK IN `('order_checkout', 'vendor_subscription')`)
  - `checkout_group_id` (`uuid`, NULLABLE)
  - `subscription_id` (`uuid`, NULLABLE)
  - `gateway` (`text`, DEFAULT `'razorpay'`)
  - `razorpay_order_id` (`text`, UNIQUE)
  - `razorpay_payment_id` (`text`, UNIQUE)
  - `razorpay_signature` (`text`)
  - `method` (`text`) — `upi`, `card`, `netbanking`, `wallet`, `cod`
  - `amount_inr` (`numeric(10,2)`, NOT NULL, CHECK `amount_inr > 0`)
  - `status` (`text`, CHECK IN `('created', 'authorized', 'captured', 'failed', 'refunded')`)
  - `raw_webhook_payload` (`jsonb`)
  - `created_at`, `updated_at`

- **`payment_webhook_events`**
  - `id` (`uuid`, PK)
  - `event_id` (`text`, UNIQUE, NOT NULL) — Razorpay `x-razorpay-event-id` header for strict idempotency
  - `event_type` (`text`, NOT NULL)
  - `razorpay_order_id` (`text`)
  - `razorpay_payment_id` (`text`)
  - `processed_at` (`timestamptz`, DEFAULT `now()`)

- **`refunds`** (Supports partial per-vendor refunds in multi-vendor checkouts)
  - `id` (`uuid`, PK)
  - `order_id` (`uuid`, FK → `orders.id` ON DELETE RESTRICT)
  - `payment_id` (`uuid`, FK → `payments.id` ON DELETE RESTRICT)
  - `razorpay_refund_id` (`text`, UNIQUE)
  - `amount_inr` (`numeric(10,2)`, NOT NULL, CHECK `amount_inr > 0`)
  - `reason` (`text`)
  - `status` (`text`, CHECK IN `('pending', 'processed', 'failed')`)
  - `initiated_by` (`uuid`, FK → `profiles.id`)
  - `created_at`, `updated_at`

### 3.6 Reviews, Notifications & Support
- **`reviews`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id`)
  - `product_id` (`uuid`, FK → `products.id` ON DELETE CASCADE)
  - `shop_id` (`uuid`, FK → `shops.id` ON DELETE CASCADE)
  - `order_id` (`uuid`, FK → `orders.id`)
  - `rating` (`integer`, CHECK `rating BETWEEN 1 AND 5`)
  - `comment` (`text`)
  - `vendor_reply` (`text`)
  - `created_at`, `updated_at`
  - UNIQUE `(user_id, product_id, order_id)`

- **`notifications`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id` ON DELETE CASCADE)
  - `title` (`text`, NOT NULL)
  - `message` (`text`, NOT NULL)
  - `type` (`text`, e.g., `'order'`, `'subscription'`, `'payment'`, `'support'`, `'system'`)
  - `link_url` (`text`)
  - `is_read` (`boolean`, DEFAULT `false`)
  - `created_at`

- **`support_tickets`**
  - `id` (`uuid`, PK)
  - `user_id` (`uuid`, FK → `profiles.id`)
  - `order_id` (`uuid`, NULLABLE, FK → `orders.id`)
  - `subject` (`text`, NOT NULL)
  - `description` (`text`, NOT NULL)
  - `status` (`text`, CHECK IN `('open', 'in_progress', 'resolved', 'closed')`, DEFAULT `'open'`)
  - `admin_notes` (`text`)
  - `created_at`, `updated_at`

---

## 4. Database Indexes & Constraints
- **Uniqueness Constraints:**
  - `products`: `UNIQUE (shop_id, slug)`
  - `cart_items`, `wishlist_items`: `UNIQUE (user_id, product_id)`
  - `reviews`: `UNIQUE (user_id, product_id, order_id)`
  - `payment_webhook_events`: `UNIQUE (event_id)`
- **Domain Check Constraints:**
  - `coupons`: `discount_value > 0`, and `IF discount_type = 'percentage' THEN discount_value <= 100`, `valid_until > valid_from`, `used_count >= 0`.
  - `orders`: `subtotal_inr >= 0`, `discount_inr >= 0`, `delivery_fee_inr >= 0`, `total_inr >= 0`.
- **Performance Indexes:**
  - `idx_shops_public`: `(approval_status, is_active, category_id)`
  - `idx_products_shop_pub`: `(shop_id, is_published)`
  - `idx_products_category`: `(category_id, is_published)`
  - `idx_orders_customer`: `(customer_id, created_at DESC)`
  - `idx_orders_shop_status`: `(shop_id, order_status, created_at DESC)`
  - `idx_orders_group`: `(checkout_group_id)`
  - `idx_subscriptions_active`: `(shop_id, status, ends_at)`
  - `idx_notifications_user_unread`: `(user_id, is_read, created_at DESC)`
  - `idx_reviews_product`: `(product_id, created_at DESC)`

---

## 5. Permissions Matrix (RLS Summary)

| Table | Customer | Vendor (Own Data Only) | Admin |
| :--- | :--- | :--- | :--- |
| `profiles` | Read/Update own (cannot alter `role`/`is_active`) | Read/Update own (cannot alter `role`/`is_active`) | Read/Update all |
| `shops` | Read `approved & active` with active subscription | Read/Update own shop (cannot alter `approval_status`) | Read/Update all |
| `vendor_subscriptions` | None | Read own | Read/Update all |
| `products` | Read `published` from `approved` + active-sub shops | CRUD own shop's products | Read/Update/Delete all |
| `cart_items` / `wishlist_items` | CRUD own | CRUD own | Read all |
| `orders` | Read own; create via Edge Function | Read own shop's orders; update `order_status` via RPC | Read/Update all |
| `order_items` | Read own (via `orders.customer_id`) | Read own shop's (via `orders.shop_id`) | Read all |
| `deliveries` | Read own order's delivery | Read/Update own shop's deliveries | Read/Update all |
| `payments` / `refunds` | Read own | Read own (subscription payments) | Read/Create all |
| `payment_webhook_events` | None (service role only) | None (service role only) | Read all |
| `coupons` | Read active & non-expired | CRUD own shop's coupons (`shop_id` = own shop) | CRUD all |
| `reviews` | Read all; Create for delivered purchases | Read all; Update `vendor_reply` on own shop | Read/Delete all |
| `notifications` | Read/Mark read own | Read/Mark read own | Create/Read all |
| `support_tickets` | Create/Read own | Create/Read own | Read/Update all |

---

## 6. Seed Data Plan
To satisfy the minimum seed requirements (**≥ 25 sample vendors**, **≥ 3 unique products per vendor**):
- A deterministic SQL seed script (`supabase/seed.sql`) will create:
  - **10+ Categories** (Fresh Produce, Bakery & Sweets, Fashion & Apparel, Electronics & Accessories, Home & Kitchen, Health & Wellness, Books & Stationery, Handmade Crafts, Sports & Fitness, Pet Care).
  - **25+ Sample Vendors & Shops** with distinct names, cities, logos, banners, and active 12-month subscriptions.
  - **75+ Unique Sample Products** (3–4 distinct products per shop) with realistic INR pricing, stock, and descriptions.
