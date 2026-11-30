import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../components/layouts/MainLayout";
import CheckoutLayout from "../components/layouts/CheckoutLayout";
import AuthLayout from "../components/layouts/AuthLayout";

import HomePage from "../pages/HomePage";

// Storefront & Product browsing
const StorePage = lazy(() => import("../pages/StorePage"));
// const ProductPage = lazy(() => import("../pages/ProductPage"));

// Auth
import AuthPage from "../pages/AuthPage";
import AccountPage from "../pages/AccountPage"
import AccountLayout from "../components/layouts/AccountLayout";

// Cart & Checkout
// const CartPage = lazy(() => import("../pages/CartPage"));
// const CheckoutPage = lazy(() => import("../pages/CheckoutPage"));

// Orders
// const OrdersPage = lazy(() => import("../pages/OrdersPage"));
// const OrderDetailPage = lazy(() => import("../pages/OrderDetailPage"));

const PageLoader = () => (
  <div className="py-16 text-center text-sm opacity-75">Loading...</div>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/store" element={<StorePage />} />
          {/* <Route path="/products/:slug" element={<ProductPage />} /> */}
          {/* <Route path="/cart" element={<CartPage />} /> */}
          {/* <Route path="/orders" element={<OrdersPage />} /> */}
          {/* <Route path="/orders/:id" element={<OrderDetailPage />} /> */}
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<AuthPage variant="login" />} />
          <Route path="/register" element={<AuthPage variant="register" />} />
        </Route>

        <Route element={<AccountLayout />}>
          <Route path="/account" element={<AccountPage />} />
        </Route>

        <Route element={<CheckoutLayout />}>
          {/* <Route path="/checkout" element={<CheckoutPage />} /> */}
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
