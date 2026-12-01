# DEVELOPMENT_ROADMAP.md — LOCAL MARKET

## Overview
Development is structured into **7 sequential, testable phases** so each layer is verified before the next begins.

---

## Phase 1: Project Initialization & Foundation
**Goal:** Establish repository, build tooling, design system, and Supabase project connection.
- Initialize Vite + React + TypeScript project with strict `tsconfig.json`.
- Set up clean folder structure (`styles/`, `lib/`, `types/`, `context/`, `hooks/`, `components/`, `pages/`, `services/`).
- Implement Modern CSS design tokens (`tokens.css`, `global.css`) with responsive breakpoints (mobile `< 768px`, tablet `768px–1024px`, desktop `> 1024px`).
- Configure Supabase client (`src/lib/supabase.ts`) using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Set up Git repository and `.gitignore` (ensuring `.env` files are never committed).

## Phase 2: Database Schema, RLS Policies & Seed Data
**Goal:** Deploy the complete PostgreSQL schema, security policies, storage buckets, and sample marketplace data.
- Write SQL migrations in `supabase/migrations/`:
  - Core tables (`profiles`, `addresses`, `categories`, `shops`, `vendor_subscriptions`, `products`, `cart_items`, `wishlist_items`, `coupons`, `orders`, `order_items`, `deliveries`, `payments`, `reviews`, `notifications`, `support_tickets`).
  - Database triggers (auto-create `profiles` on signup, `updated_at` maintenance, product/shop rating aggregation).
  - Strict Row-Level Security (RLS) policies for every table and Supabase Storage bucket (`shop-assets`, `product-images`).
- Write `supabase/seed.sql` with **25+ sample vendors/shops** and **75+ unique sample products** (at least 3 per vendor).

## Phase 3: Authentication & Role-Based Routing
**Goal:** Real user authentication, session persistence, and role-guarded navigation.
- Implement `AuthContext` wired to `supabase.auth.onAuthStateChange` and `profiles` role lookup.
- Build `LoginPage`, `RegisterPage`, and `ProtectedRoute` / `RoleGuard` components.
- Implement `ProfilePage` and `addresses` CRUD.

## Phase 4: Public Marketplace & Curated Discovery
**Goal:** Premium storefront experience without dumping all products on the homepage.
- Build `HomePage` (hero, categories, featured shops, top-rated highlights, coupon banner, vendor CTA).
- Build `ShopsDirectoryPage`, `ShopStorefrontPage` (isolated vendor catalog), `ProductDetailPage`, and `SearchPage`.
- Wire `CartContext` and `Wishlist` functionality.

## Phase 5: Razorpay Integration, Subscriptions & Checkout
**Goal:** Real payment processing and server-side verification for both vendor subscriptions and customer orders.
- Implement Supabase Edge Functions:
  - `create-razorpay-order`
  - `verify-razorpay-payment`
  - `razorpay-webhook` (with `payment_webhook_events` deduplication)
  - `place-cod-order`
  - `admin-vendor-decision`
  - `admin-process-refund`
- Build `VendorRegisterPage` with ₹999/12-month Razorpay subscription payment and pending-approval state.
- Build `CheckoutPage` supporting Razorpay (UPI, Cards, NetBanking, Wallets) and Cash on Delivery (COD), splitting multi-vendor carts into isolated vendor orders.
- Build `CustomerOrdersPage` and `CustomerOrderDetailPage`.

## Phase 6: Vendor & Admin Dashboards, Delivery, Reviews, Analytics & Support
**Goal:** Complete operational portals and engagement features.
- **Vendor Portal:** `VendorDashboardPage`, `VendorShopSettingsPage`, `VendorProductsPage` (with Storage image upload), `VendorOrdersPage` (self-delivery & delivery partner assignment), `VendorCouponsPage`, `VendorSubscriptionPage`, `VendorAnalyticsPage`.
- **Admin Portal:** `AdminDashboardPage`, `AdminVendorsPage` (approval/rejection workflow), `AdminSubscriptionsPage`, `AdminProductsPage`, `AdminOrdersPage`, `AdminPaymentsPage`, `AdminCouponsPage`, `AdminCustomersPage`, `AdminSupportPage`, `AdminAnalyticsPage`.
- **Engagement:** `reviews` submission & vendor replies, `notifications` bell & page, `SupportPage` ticketing.

## Phase 7: Testing, Security Audit & EdgeOne Pages Deployment
**Goal:** Verify correctness, security isolation, responsiveness, and deploy to production.
- **Testing Strategy:**
  - *Unit & Integration Tests:* Price/coupon calculation, cart splitting, formatter utilities.
  - *Database & RLS Verification:* Test queries as Customer A, Vendor A, Vendor B, and Admin to verify Vendor B cannot read/modify Vendor A's products, coupons, or orders, and non-admins cannot escalate `profiles.role`.
  - *Payment & Concurrency Testing:* End-to-end Razorpay Test Mode verification (UPI/Card/NetBanking/Wallet + duplicate webhook idempotency + stock restoration on failed payment + partial per-vendor refund + COD flow).
  - *Responsive & Cross-Browser QA:* Verify mobile, tablet, and desktop layouts.
- **Deployment:**
  - Push to GitHub, connect to **EdgeOne Pages**, configure `edgeone.json` (SPA fallback rewrite, asset cache headers, CSP/security headers) and public env vars, and verify live production build.
