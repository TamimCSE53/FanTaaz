// src/App.jsx
import { useEffect } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { CartProvider, useCart } from './context/CartContext';
import { ADMIN_BASE, ADMIN_LOGIN_PATH } from './utils/adminPath';
import { getId } from './utils/format';
import RequireAdmin from './components/RequireAdmin';
import Header from './components/Header';
import HeaderCarousel from './components/HeaderCarousel';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import SearchPage from './pages/SearchPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import SupportPage from './pages/SupportPage';
import QrPayPage from './pages/QrPayPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import VerifyPage from './pages/VerifyPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ProfilePage from './pages/ProfilePage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLayout from './admin/AdminLayout';
import ProductsPage from './admin/ProductsPage';
import ProductForm from './admin/ProductForm';
import CategoriesPage from './admin/CategoriesPage';
import HeroPage from './admin/HeroPage';
import SalesPage from './admin/SalesPage';
import OrdersPage from './admin/OrdersPage';
import UsersPage from './admin/UsersPage';

function ClientLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { categories, announcements } = useStore();
  const { isLoggedIn, user } = useAuth();
  const { count } = useCart();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  const messages = announcements.filter((a) => a.active).map((a) => a.text);

  const menu = categories.map((c) => ({
    name: c.name,
    to: `/category/${getId(c)}`,
    children: [],
  }));

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col bg-[#f4f6fb]">
      {/* Sticky only on tablets and up, so phones keep most of the screen for content */}
      <div className="z-50 md:sticky md:top-0">
        <HeaderCarousel messages={messages} />
        <Header
          cartCount={count}
          categories={menu}
          isLoggedIn={isLoggedIn}
          user={user}
          onLogin={() => navigate('/login')}
          onSignup={() => navigate('/signup')}
          onProfile={() => navigate('/profile')}
          onCart={() => navigate('/cart')}
          onTrack={() => navigate('/track')}
        />
      </div>

      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-3 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <CartProvider>
            <Routes>
              <Route element={<ClientLayout />}>
                <Route index element={<HomePage />} />
                <Route path="category/:categoryId" element={<CategoryPage />} />
                <Route path="search" element={<SearchPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="qr-pay" element={<QrPayPage />} />
                <Route path="track" element={<SupportPage topic="track" />} />
                <Route path="returns" element={<SupportPage topic="returns" />} />
                <Route path="shipping" element={<SupportPage topic="shipping" />} />
                <Route path="faq" element={<SupportPage topic="faq" />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
              <Route path="verify" element={<VerifyPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path={ADMIN_LOGIN_PATH.slice(1)} element={<AdminLoginPage />} />

              <Route
                path={ADMIN_BASE.slice(1)}
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<Navigate to="products" replace />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="products/new" element={<ProductForm />} />
                <Route path="products/:id/edit" element={<ProductForm />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="hero" element={<HeroPage />} />
                <Route path="sales" element={<SalesPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}

export default App;