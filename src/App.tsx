import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { CartProvider } from './context/CartContext';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/guards/ProtectedRoute';
import { GuestOnlyRoute } from './components/guards/GuestOnlyRoute';
import { ApprovedVendorRoute } from './components/guards/ApprovedVendorRoute';
import { AdminRoute } from './components/guards/AdminRoute';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminApplicationsPage } from './pages/admin/AdminApplicationsPage';
import { AdminVendorsPage } from './pages/admin/AdminVendorsPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminSupportPage } from './pages/admin/AdminSupportPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { HomePage } from './pages/HomePage';
import { VendorsDirectoryPage } from './pages/VendorsDirectoryPage';
import { ShopStorefrontPage } from './pages/ShopStorefrontPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SearchPage } from './pages/SearchPage';
import { CategoryPage } from './pages/CategoryPage';
import { BecomeVendorPage } from './pages/BecomeVendorPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { AccountOverviewPage } from './pages/account/AccountOverviewPage';
import { AccountProfilePage } from './pages/account/AccountProfilePage';
import { AccountAddressesPage } from './pages/account/AccountAddressesPage';
import { AccountWishlistPage } from './pages/account/AccountWishlistPage';
import { AccountOrdersPage } from './pages/account/AccountOrdersPage';
import { AccountNotificationsPage } from './pages/account/AccountNotificationsPage';
import { CustomerSupportPage } from './pages/account/CustomerSupportPage';
import { OrderDetailPage } from './pages/account/OrderDetailPage';
import { OrderConfirmationPage } from './pages/account/OrderConfirmationPage';
import { CartPage } from './pages/checkout/CartPage';
import { CheckoutPage } from './pages/checkout/CheckoutPage';
import { PaymentStatusPage } from './pages/checkout/PaymentStatusPage';
import { VendorApplyPage } from './pages/vendor/VendorApplyPage';
import { VendorApplicationStatusPage } from './pages/vendor/VendorApplicationStatusPage';
import { ShopOnboardingPage } from './pages/vendor/ShopOnboardingPage';
import { SubscriptionSelectPage } from './pages/vendor/SubscriptionSelectPage';
import { SubscriptionStatusPage } from './pages/vendor/SubscriptionStatusPage';
import { VendorOverviewPage } from './pages/vendor/dashboard/VendorOverviewPage';
import { VendorProductsPage } from './pages/vendor/dashboard/VendorProductsPage';
import { VendorOrdersPage } from './pages/vendor/dashboard/VendorOrdersPage';
import { VendorAnalyticsPage } from './pages/vendor/dashboard/VendorAnalyticsPage';
import { VendorNotificationsPage } from './pages/vendor/dashboard/VendorNotificationsPage';
import { VendorReviewsPage } from './pages/vendor/dashboard/VendorReviewsPage';
import { VendorSupportPage } from './pages/vendor/dashboard/VendorSupportPage';
import { VendorSettingsPage } from './pages/vendor/dashboard/VendorSettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <CartProvider>
          <ScrollToTop />
          <Layout>
            <Routes>
              {/* Public Marketplace Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/vendors" element={<VendorsDirectoryPage />} />
              <Route path="/shop/:slug" element={<ShopStorefrontPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/become-a-vendor" element={<BecomeVendorPage />} />
              <Route path="/wishlist" element={<AccountWishlistPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/checkout/success/:groupId"
                element={
                  <ProtectedRoute>
                    <OrderConfirmationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment/status"
                element={
                  <ProtectedRoute>
                    <PaymentStatusPage />
                  </ProtectedRoute>
                }
              />

              {/* Auth Routes */}
              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestOnlyRoute>
                    <RegisterPage />
                  </GuestOnlyRoute>
                }
              />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Protected Customer Account Routes */}
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <AccountOverviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/profile"
                element={
                  <ProtectedRoute>
                    <AccountProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/addresses"
                element={
                  <ProtectedRoute>
                    <AccountAddressesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/wishlist"
                element={
                  <ProtectedRoute>
                    <AccountWishlistPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/orders"
                element={
                  <ProtectedRoute>
                    <AccountOrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/orders/:orderId"
                element={
                  <ProtectedRoute>
                    <OrderDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/notifications"
                element={
                  <ProtectedRoute>
                    <AccountNotificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account/support"
                element={
                  <ProtectedRoute>
                    <CustomerSupportPage />
                  </ProtectedRoute>
                }
              />

              {/* Stage 6: Vendor Application & Approved Vendor Onboarding/Subscription */}
              <Route
                path="/vendor/apply"
                element={
                  <ProtectedRoute>
                    <VendorApplyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor/application-status"
                element={
                  <ProtectedRoute>
                    <VendorApplicationStatusPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor/onboarding"
                element={
                  <ApprovedVendorRoute>
                    <ShopOnboardingPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/subscription/select"
                element={
                  <ApprovedVendorRoute>
                    <SubscriptionSelectPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/subscription"
                element={
                  <ApprovedVendorRoute>
                    <SubscriptionStatusPage />
                  </ApprovedVendorRoute>
                }
              />

              {/* Stage 7: Complete Vendor Dashboard (Approved Vendors Only) */}
              <Route
                path="/vendor/dashboard"
                element={
                  <ApprovedVendorRoute>
                    <VendorOverviewPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/products"
                element={
                  <ApprovedVendorRoute>
                    <VendorProductsPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/orders"
                element={
                  <ApprovedVendorRoute>
                    <VendorOrdersPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/analytics"
                element={
                  <ApprovedVendorRoute>
                    <VendorAnalyticsPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/notifications"
                element={
                  <ApprovedVendorRoute>
                    <VendorNotificationsPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/reviews"
                element={
                  <ApprovedVendorRoute>
                    <VendorReviewsPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/support"
                element={
                  <ApprovedVendorRoute>
                    <VendorSupportPage />
                  </ApprovedVendorRoute>
                }
              />
              <Route
                path="/vendor/settings"
                element={
                  <ApprovedVendorRoute>
                    <VendorSettingsPage />
                  </ApprovedVendorRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminOverviewPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/applications"
                element={
                  <AdminRoute>
                    <AdminApplicationsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/vendors"
                element={
                  <AdminRoute>
                    <AdminVendorsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <AdminRoute>
                    <AdminProductsPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <AdminRoute>
                    <AdminCustomersPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <AdminRoute>
                    <AdminOrdersPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/support"
                element={
                  <AdminRoute>
                    <AdminSupportPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <AdminRoute>
                    <AdminNotificationsPage />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </CartProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
