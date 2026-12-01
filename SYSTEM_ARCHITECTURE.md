# SYSTEM_ARCHITECTURE.md — LOCAL MARKET

## 1. High-Level Architecture Overview
LOCAL MARKET follows a **modern Jamstack / BaaS (Backend-as-a-Service) + Serverless Edge Functions** architecture:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        Client (Browser / Mobile)                        │
│        React 18+ • TypeScript • Vite • Modern CSS (Responsive)          │
└───────────────┬───────────────────────────────────┬─────────────────────┘
                │ HTTPS (REST / PostgREST / Auth)   │ HTTPS (Signed API)
                ▼                                   ▼
┌───────────────────────────────┐   ┌─────────────────────────────────────┐
│       EdgeOne Pages CDN       │   │     Supabase Edge Functions (Deno)  │
│  Static SPA Hosting & Routing │   │  • create-razorpay-order            │
└───────────────────────────────┘   │  • verify-razorpay-payment          │
                                    │  • razorpay-webhook                 │
                                    │  • create-subscription-order        │
                                    │  • verify-subscription-payment      │
                                    │  • admin-actions (approve/suspend)  │
                                    └──────────────────┬──────────────────┘
                                                       │ Service Role (Internal)
┌──────────────────────────────────────────────────────▼──────────────────┐
│                         Supabase Platform                               │
│  ┌────────────────────┐  ┌──────────────────┐  ┌─────────────────────┐  │
│  │  Supabase Auth     │  │  PostgreSQL DB   │  │  Supabase Storage   │  │
│  │  (JWT + Roles)     │  │  (Strict RLS)    │  │  (Shop/Product Media│  │
│  └────────────────────┘  └──────────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                ▲
                │ Server-to-Server Webhooks & Orders API
┌───────────────┴─────────────────────────────────────────────────────────┐
│                           Razorpay Gateway                              │
│     UPI • Cards • NetBanking • Wallets • Webhook Signature Verification │
└─────────────────────────────────────────────────────────────────────────┘
```

### Architectural Principles
1. **Database-First Security:** All client reads/writes go through Supabase PostgREST protected by strict PostgreSQL Row-Level Security (RLS).
2. **Privileged Operations in Edge Functions:** Any operation requiring secret keys (Razorpay order creation, payment signature verification, webhook handling) or cross-tenant authority (admin vendor approval, checkout atomic order creation with coupon/inventory validation) runs inside **Supabase Edge Functions**.
3. **Strict Tenant Isolation:** Every vendor-owned entity carries `shop_id` / `vendor_id`. RLS policies verify `auth.uid()` ownership before permitting mutations or private reads.

---

## 2. Frontend Architecture & Folder Structure
The frontend is a single-page application (SPA) built with **React + Vite + TypeScript** and **Modern CSS** (CSS Custom Properties, Grid/Flexbox, CSS Modules or structured modular stylesheets—no heavy UI framework bloat).

```text
src/
├── main.tsx                    # App bootstrap, providers
├── App.tsx                     # Root router & layout shell
├── styles/
│   ├── tokens.css              # Design tokens (colors, typography, spacing, radii)
│   ├── global.css              # Reset, base styles, responsive utilities
│   └── components.css          # Shared UI primitives
├── lib/
│   ├── supabase.ts             # Typed Supabase client (anon key only)
│   ├── razorpay.ts             # Razorpay Checkout script loader & typings
│   └── formatters.ts           # Currency (₹ INR), dates, status labels
├── types/
│   ├── database.types.ts       # Generated/strictly typed DB schema interfaces
│   └── domain.types.ts         # Cart, Checkout, Analytics, UI state types
├── context/
│   ├── AuthContext.tsx         # Supabase session, user profile, role state
│   ├── CartContext.tsx         # Persistent cart (DB-synced for logged-in, local for guest)
│   └── ToastContext.tsx        # Global toast/feedback notifications
├── hooks/
│   ├── useShops.ts             # Shop queries & filtering
│   ├── useProducts.ts          # Product queries & pagination
│   ├── useOrders.ts            # Customer/Vendor order hooks
│   └── useNotifications.ts     # Realtime/polled notification hooks
├── components/
│   ├── layout/                 # Navbar, Footer, MobileDrawer, DashboardSidebar
│   ├── common/                 # Button, Modal, Badge, Pagination, StarRating, EmptyState
│   ├── marketplace/            # ShopCard, ProductCard, CategoryPill, CouponBanner
│   └── guards/                 # ProtectedRoute, RoleGuard (customer/vendor/admin)
├── pages/
│   ├── public/                 # HomePage, ShopsDirectoryPage, ShopStorefrontPage,
│   │                           # ProductDetailPage, SearchPage, SupportPage
│   ├── auth/                   # LoginPage, RegisterPage, VendorRegisterPage
│   ├── customer/               # CartPage, WishlistPage, CheckoutPage, OrdersPage,
│   │                           # OrderDetailPage, ProfilePage, NotificationsPage
│   ├── vendor/                 # VendorDashboard, VendorShopSettings, VendorProducts,
│   │                           # VendorOrders, VendorSubscription, VendorAnalytics
│   └── admin/                  # AdminDashboard, AdminVendors, AdminSubscriptions,
│                               # AdminOrders, AdminProducts, AdminCoupons,
│                               # AdminCustomers, AdminSupport, AdminAnalytics
└── services/
    ├── api.ts                  # Edge Function invocation helpers
    ├── catalogService.ts       # Public & vendor catalog queries
    ├── orderService.ts         # Checkout, order status, delivery updates
    └── storageService.ts       # Image upload/URL helpers for Supabase Storage
```

---

## 3. Backend Architecture (Supabase + Edge Functions)
Instead of maintaining a separate Node/Express server, the backend leverages Supabase's managed stack:

1. **Supabase PostgreSQL:**
   - Relational schema with foreign keys, check constraints, indexes, and triggers.
   - Database functions (`RPC`) and triggers for `updated_at` timestamps, rating aggregation, and stock adjustments.
2. **Supabase Auth:**
   - Email/password authentication with JWT claims.
   - Automatic `profiles` row creation via PostgreSQL trigger on `auth.users` insert.
3. **Supabase Storage:**
   - Public-read, authenticated-write buckets:
     - `shop-assets` (shop logos, banners)
     - `product-images` (product gallery photos)
   - Path convention: `{vendor_id}/{entity_id}/{filename}` so Storage RLS policies can enforce vendor ownership.
4. **Supabase Edge Functions (Deno/TypeScript):**
   - `create-razorpay-order`: Runs an atomic PostgreSQL RPC to validate stock, shop approval/subscription status, authoritative product prices, and coupons; creates pending `orders` (or pending `vendor_subscriptions` for ₹999); creates a Razorpay Order via Razorpay REST API; records a `payments` row (`status = 'created'`); and returns `razorpay_order_id` and public `key_id`.
   - `verify-razorpay-payment`: Verifies `payments.user_id = auth.uid()`, computes HMAC-SHA256 with `RAZORPAY_KEY_SECRET`, checks captured amount/currency match, and invokes an idempotent DB transition to mark `payments.status = 'captured'` and activate the order(s) or subscription.
   - `razorpay-webhook`: Asynchronous source-of-truth listener verifying `X-Razorpay-Signature` against the raw body and deduplicating via `x-razorpay-event-id` stored in `payment_webhook_events` (`UNIQUE (event_id)`) for `payment.captured`, `payment.failed` (restores reserved stock), and `refund.processed`.
   - `place-cod-order`: Server-side atomic validation of stock, prices, shop status, and coupons for Cash on Delivery orders before creating confirmed `orders` records.
   - `admin-vendor-decision`: Admin-only function to approve/reject/suspend vendors, activate initial 12-month subscription validity upon approval, and send notifications.
   - `admin-process-refund`: Admin-only function to issue full or partial per-vendor refunds via Razorpay Refunds API against `razorpay_payment_id` for a specific `order_id`.

---

## 4. Core Workflows

### 4.1 Vendor Subscription & Approval Workflow
1. User registers account and fills out **Vendor Onboarding Form** (shop name, category, address, description, delivery options).
2. Frontend calls `create-razorpay-order` (`purpose = 'vendor_subscription'`, server-hardcoded **₹999**).
3. User completes payment via Razorpay Checkout modal (UPI/Card/NetBanking/Wallet).
4. Frontend calls `verify-razorpay-payment` (and/or `razorpay-webhook` fires) -> Edge Function verifies HMAC signature -> marks `payments.status = 'captured'`, sets `vendor_subscriptions.status = 'paid_pending_approval'`, and sets `shops.approval_status = 'pending_approval'`.
5. Admin reviews the vendor in **Admin Dashboard → Vendors** (sees verified payment) and clicks **Approve**.
6. `admin-vendor-decision` sets `profiles.role = 'vendor'`, `shops.approval_status = 'approved'`, `shops.is_active = true`, and activates `vendor_subscriptions` (`status = 'active'`, `starts_at = now()`, `ends_at = now() + interval '12 months'`).
7. **Renewal:** Existing approved vendors renew via `VendorSubscriptionPage`; upon payment verification, `ends_at` extends to `GREATEST(current_ends_at, now()) + interval '12 months'`.

### 4.2 Customer Checkout & Multi-Vendor Order Workflow
1. Customer adds products (possibly from multiple shops) to Cart and optionally applies a coupon.
2. At Checkout, customer selects a shipping address and payment method (**Razorpay** or **COD**).
3. **Atomic Checkout & Splitting:**
   - Edge Function runs an atomic PostgreSQL RPC that verifies shop approval & active subscription, computes authoritative prices from `products`, validates coupon rules (allocating platform-wide discounts proportionally across shops and shop-specific discounts to the matching shop), and atomically decrements `products.stock_quantity`.
   - Creates **one `orders` record per vendor** sharing a `checkout_group_id`.
4. **Payment:**
   - *Online (Razorpay):* `orders` start with `payment_status = 'pending'`, `order_status = 'pending'`. `create-razorpay-order` creates a single Razorpay order for the grand total `SUM(orders.total_inr)`. On `verify-razorpay-payment` or `razorpay-webhook` (`payment.captured`), all linked orders transition to `payment_status = 'paid'`, `order_status = 'confirmed'`. On `payment.failed` or abandonment timeout, stock is restored and orders are marked `cancelled`/`failed`.
   - *COD:* `place-cod-order` creates `orders` with `payment_method = 'cod'`, `payment_status = 'pending'`, `order_status = 'confirmed'`.
5. **Fulfillment, Delivery & Partial Refunds:**
   - Vendor sees only their own `orders` in Vendor Dashboard and updates fulfillment via **Self-Delivery** or **Delivery Partner**.
   - If one vendor's order in a multi-vendor checkout is cancelled/returned after online payment, `admin-process-refund` issues a partial Razorpay refund for that specific `orders.total_inr` without impacting sibling orders.

---

## 5. Deployment Architecture (EdgeOne Pages)
- **Source Control:** Git repository hosted on GitHub (`main` branch for production, feature branches + PRs for development).
- **Build Pipeline:** EdgeOne Pages connects to GitHub, runs `npm ci && npm run build`, and publishes `dist/` to global edge nodes.
- **SPA Routing & Headers (`edgeone.json`):**
  - Rewrite rule: all non-asset routes (`/*` excluding `/assets/*`) rewrite to `/index.html` with HTTP `200` so client-side routes (`/shop/:slug`, `/vendor/orders`, etc.) resolve cleanly.
  - Cache headers: `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`; `Cache-Control: no-cache` on `/index.html`.
  - Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and a Content Security Policy (CSP) permitting Supabase (`*.supabase.co`) and Razorpay Checkout (`https://checkout.razorpay.com`, `https://api.razorpay.com`).
- **Environment Variables:**
  - *EdgeOne Pages (Public):* `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_RAZORPAY_KEY_ID`
  - *Supabase Edge Functions (Secrets):* `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
