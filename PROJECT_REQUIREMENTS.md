# PROJECT_REQUIREMENTS.md — LOCAL MARKET

## 1. Executive Summary & Vision
**LOCAL MARKET** is a full-stack, multi-vendor e-commerce marketplace designed to empower local businesses to establish an online presence. Local businesses register on the platform, pay an annual subscription fee of **₹999** (valid for **12 months**), undergo payment verification and administrator approval, and launch dedicated digital storefronts to showcase products, accept online and Cash on Delivery (COD) orders, and manage fulfillment.

---

## 2. User Personas & Roles
| Role | Description | Key Capabilities |
| :--- | :--- | :--- |
| **Guest** | Unauthenticated visitor | Browse homepage, explore shops, search/filter products, view shop storefronts and product details, read reviews. |
| **Customer** | Registered shopper | Manage profile & addresses, use persistent cart & wishlist, apply coupons, checkout via Razorpay or COD, track orders, submit reviews/ratings, open support tickets, receive notifications. |
| **Vendor** | Local business owner | Register & pay ₹999/year subscription, manage shop profile/branding, CRUD own products & inventory, view & fulfill own orders (self-delivery or delivery partner), view shop analytics, respond to reviews. |
| **Admin** | Platform operator | Approve/reject/suspend vendors, verify subscriptions & payments, manage customers, moderate products, oversee all orders & payouts, manage platform coupons, resolve support tickets, view platform-wide analytics. |

---

## 3. Confirmed Business Requirements

### 3.1 Marketplace & Catalog
- **Platform Name:** LOCAL MARKET
- **Design Standard:** Premium, modern marketplace UI responsive across **mobile, tablet, and desktop**.
- **Homepage Curation Rule:** Do **not** dump all vendor products onto the homepage. The homepage must present curated sections (hero, categories, featured/verified shops, trending/top-rated highlights, deals/coupons) and direct users into dedicated shop storefronts or paginated search/category views.
- **Sample Seed Data:**
  - Minimum **25 sample vendors** across diverse local business categories (e.g., Groceries, Bakery, Apparel, Electronics, Home Decor, Pharmacy, Books, Handmade Crafts, etc.).
  - Each vendor has a **separate shop** with unique branding, slug, and metadata.
  - Each vendor has **at least 3 unique sample products** (minimum 75 unique products total).

### 3.2 Vendor Onboarding & Subscription
- **Subscription Price:** **₹999** per year (INR).
- **Subscription Validity:** **12 months**.
  - *Initial Onboarding:* The 12-month validity clock (`starts_at` → `ends_at`) begins upon **Administrator approval** (so vendors do not lose paid days while awaiting review).
  - *Renewals:* For already-approved shops, renewal extends from `GREATEST(current_ends_at, now()) + 12 months`.
- **Approval Gate:** Vendor storefront visibility and selling privileges require **both**:
  1. Verified Razorpay subscription payment (server-side signature/webhook verification).
  2. Explicit **Administrator approval**.
- **Expiry & Renewal:** Expired subscriptions automatically hide the storefront and block new customer orders (enforced at the database RLS/query layer) until renewed for another 12 months. Vendors retain access to fulfill in-flight orders placed prior to expiry.

### 3.3 Shopping, Cart, Wishlist & Checkout
- **Cart & Wishlist:** Customers can add/remove/update quantities in a persistent shopping cart and save items to a wishlist.
- **Multi-Vendor Cart Handling:** Cart items are grouped by vendor/shop. Orders split cleanly into vendor-scoped `orders` records linked by a shared `checkout_group_id` so each vendor only sees and fulfills their own items, and per-vendor cancellations/refunds can be processed independently.
- **Coupons:** Support platform-wide and vendor-specific percentage/flat discount coupons with validity dates, minimum order thresholds, and usage limits.

### 3.4 Payments & Gateway
- **Gateway:** **Razorpay** (no fake/mock payment verification).
- **Supported Payment Methods:**
  - UPI
  - Debit Cards
  - Credit Cards
  - Net Banking
  - Supported Wallets
  - Cash on Delivery (COD)
- **Verification:** All online payments (customer orders and vendor subscriptions) must be verified server-side using Razorpay HMAC-SHA256 signature verification and/or signed Razorpay webhooks before updating database payment/order/subscription status.

### 3.5 Order Fulfillment & Delivery
- **Dual Delivery Modes:**
  1. **Vendor Self-Delivery:** Vendor manages dispatch, rider/contact details, and status updates directly.
  2. **Delivery Partner:** Order assigned to an integrated/tracked delivery partner record with tracking ID, partner name, and status lifecycle.
- **Order Lifecycle:** `pending` → `confirmed` → `packed` → `shipped` / `out_for_delivery` → `delivered` (plus `cancelled` / `returned` / `refund_requested`).

### 3.6 Engagement, Analytics & Support
- **Reviews & Ratings:** Verified buyers can leave star ratings (1–5) and text reviews on products and shops.
- **Notifications:** In-app notification center for order status updates, subscription approvals/expiry alerts, payment confirmations, and support replies.
- **Analytics:**
  - *Vendor Analytics:* Revenue, order counts, top-selling products, average rating, fulfillment breakdown.
  - *Admin Analytics:* GMV, active vendors, subscription revenue, order volume, category performance.
- **Customer Support:** Ticketing system allowing customers and vendors to submit inquiries/disputes and admins to track and resolve them.

---

## 4. Non-Functional & Engineering Requirements
- **Strict Data Isolation:** Vendors can only read/write their own shop, products, and vendor-scoped order items, enforced at the PostgreSQL **Row-Level Security (RLS)** layer.
- **Zero Secret Exposure:** Razorpay `key_secret`, webhook secrets, and Supabase `service_role` keys must never exist in frontend code or `VITE_*` environment variables.
- **Real Authentication:** Powered exclusively by Supabase Auth (no hardcoded/fake auth bypasses).
- **Performance & Responsiveness:** Mobile-first Modern CSS, code-split routes via Vite, optimized image delivery via Supabase Storage.
- **Deployment:** Automated Git/GitHub workflow deploying the static SPA to **EdgeOne Pages**, backed by Supabase Cloud (PostgreSQL, Auth, Storage, Edge Functions).
