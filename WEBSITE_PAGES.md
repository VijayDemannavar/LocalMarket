# WEBSITE_PAGES.md — LOCAL MARKET

## 1. Navigation & Layout Architecture
- **Public Shell:** Sticky top header (LOCAL MARKET logo, search bar, category quick-links, Cart badge, Wishlist badge, Notifications bell, Account/Vendor CTA), responsive mobile drawer, and structured footer.
- **Dashboard Shell (Vendor & Admin):** Collapsible left sidebar + top utility bar, responsive across desktop, tablet, and mobile.
- **Homepage Rule:** The homepage **must not** list all vendor products. It serves as a curated discovery hub leading into individual shop storefronts and filtered search pages.

---

## 2. Public Pages

| Route | Page Name | Purpose & Key Sections |
| :--- | :--- | :--- |
| `/` | **HomePage** | Hero banner ("Shop Local, Support Neighborhood Businesses"), Category grid, Featured Verified Shops (carousel/grid of 6–8 shops), Curated Top-Rated Picks (limited highlight), Active Platform Coupons banner, "Become a Vendor (₹999/year)" CTA. |
| `/shops` | **ShopsDirectoryPage** | Paginated directory of all approved shops with search, category filter, city filter, and rating sort. |
| `/shop/:slug` | **ShopStorefrontPage** | Dedicated vendor storefront: shop banner, logo, verification badge, rating, delivery modes supported, shop-specific coupons, and paginated/filterable catalog of **that vendor's products only**. |
| `/product/:shopSlug/:productSlug` | **ProductDetailPage** | Image gallery, price & discount, stock status, quantity selector, Add to Cart, Add to Wishlist, shop info card, customer reviews & ratings, related items from the same shop. |
| `/search` | **SearchPage** | Global product & shop search with filters (category, price range, rating, delivery mode) and pagination. |
| `/support` | **SupportPage** | FAQs, contact info, and form to submit a customer support ticket (authenticated users) + ticket status tracker. |

---

## 3. Authentication & Onboarding Pages

| Route | Page Name | Purpose & Key Sections |
| :--- | :--- | :--- |
| `/login` | **LoginPage** | Email & password sign-in via Supabase Auth, password reset link, redirect to intended page. |
| `/register` | **RegisterPage** | Customer registration form (name, email, phone, password) with validation. |
| `/vendor/register` | **VendorRegisterPage** | Multi-step vendor onboarding: (1) Account/Business details, (2) Shop setup (name, category, address, delivery preferences), (3) **₹999/year Razorpay Subscription Checkout**, (4) Confirmation screen showing "Payment Verified — Pending Admin Approval" (12-month validity starts upon Admin approval). |

---

## 4. Customer Pages (Authenticated: Customer / Vendor / Admin)

| Route | Page Name | Purpose & Key Sections |
| :--- | :--- | :--- |
| `/cart` | **CartPage** | Items grouped by vendor/shop, quantity controls, coupon code input, price breakdown, Proceed to Checkout. |
| `/wishlist` | **WishlistPage** | Saved products grid with quick "Move to Cart" and remove actions. |
| `/checkout` | **CheckoutPage** | Saved address selection / new address form, order summary grouped by shop, payment method selection (**Razorpay: UPI / Cards / NetBanking / Wallets** OR **Cash on Delivery**), Place Order action. |
| `/orders` | **CustomerOrdersPage** | List of placed orders with status badges, payment status, and quick link to details. |
| `/orders/:id` | **CustomerOrderDetailPage** | Itemized order breakdown, delivery mode (Self-Delivery vs. Delivery Partner + tracking ID), status timeline, cancel/support action, and "Write a Review" for delivered items. |
| `/profile` | **ProfilePage** | Edit personal details, manage saved delivery addresses, change password. |
| `/notifications` | **NotificationsPage** | Full list of notifications with mark-as-read / mark-all-read controls. |

---

## 5. Vendor Dashboard Pages (Authenticated: Vendor with Active Shop)

| Route | Page Name | Purpose & Key Sections |
| :--- | :--- | :--- |
| `/vendor` | **VendorDashboardPage** | KPI cards (Total Revenue, Pending Orders, Active Products, Shop Rating), subscription status banner (valid until date / renewal alert), recent orders table. |
| `/vendor/shop` | **VendorShopSettingsPage** | Edit shop name, description, logo, banner, address, contact info, and toggle Self-Delivery / Delivery Partner support. |
| `/vendor/products` | **VendorProductsPage** | List of vendor's own products with search, stock status, publish toggle, Create/Edit/Delete product modal or sub-route with image upload to Supabase Storage. |
| `/vendor/orders` | **VendorOrdersPage** | Vendor-scoped orders queue. Filter by status; update order status (`confirmed` → `packed` → `shipped` → `delivered`); assign **Self-Delivery** or **Delivery Partner** details & tracking number. |
| `/vendor/coupons` | **VendorCouponsPage** | Create and manage shop-specific discount coupons. |
| `/vendor/subscription` | **VendorSubscriptionPage** | Current plan details (₹999/year, start/end dates, payment receipt, approval status) and 12-month renewal checkout via Razorpay. |
| `/vendor/analytics` | **VendorAnalyticsPage** | Revenue trends, order volume by status, top-selling products, and customer rating breakdown. |

---

## 6. Admin Dashboard Pages (Authenticated: Admin)

| Route | Page Name | Purpose & Key Sections |
| :--- | :--- | :--- |
| `/admin` | **AdminDashboardPage** | Platform GMV, subscription revenue, pending vendor approvals count, open support tickets, recent activity feed. |
| `/admin/vendors` | **AdminVendorsPage** | Review vendor applications (verify ₹999 payment status), **Approve / Reject / Suspend** shops, inspect shop details. |
| `/admin/subscriptions` | **AdminSubscriptionsPage** | Audit all vendor subscriptions, validity dates, renewals, and Razorpay payment IDs. |
| `/admin/products` | **AdminProductsPage** | Platform-wide product moderation (unpublish/flag policy-violating items). |
| `/admin/orders` | **AdminOrdersPage** | Global order oversight across all shops, filter by shop/status/payment method, and issue per-vendor **Refunds** on cancelled/returned online orders. |
| `/admin/payments` | **AdminPaymentsPage** | Razorpay & COD transaction ledger, webhook verification status, payment purpose (`order_checkout` vs `vendor_subscription`). |
| `/admin/coupons` | **AdminCouponsPage** | Create/manage platform-wide promotional coupons. |
| `/admin/customers` | **AdminCustomersPage** | View registered customers, account status, and order history counts. |
| `/admin/support` | **AdminSupportPage** | Support ticket queue with status updates (`open` → `in_progress` → `resolved`) and admin resolution notes. |
| `/admin/analytics` | **AdminAnalyticsPage** | Platform-wide GMV, category performance, vendor growth, and conversion metrics. |
