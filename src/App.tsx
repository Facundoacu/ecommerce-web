// RUTAS: qué página se muestra según la URL.
// Todas van "dentro" del Layout, así comparten el encabezado y el pie.
import { Route, Routes } from 'react-router-dom';
import { RequireAdmin } from './auth/RequireAdmin';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminProductPage } from './pages/admin/AdminProductPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { NewProductPage } from './pages/admin/NewProductPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LoginPage } from './pages/LoginPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { PurchaseResultPage } from './pages/PurchaseResultPage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/producto/:slug" element={<ProductPage />} />
        <Route path="/ingresar" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Compra: piden sesión. RequireAuth manda a /ingresar y después vuelve */}
        <Route element={<RequireAuth />}>
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/compra/resultado" element={<PurchaseResultPage />} />
          <Route path="/mis-compras" element={<MyOrdersPage />} />
        </Route>

        {/* Panel: solo admin. RequireAdmin decide si deja pasar a las rutas de adentro */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminProductsPage />} />
          <Route path="/admin/ordenes" element={<AdminOrdersPage />} />
          <Route path="/admin/productos/nuevo" element={<NewProductPage />} />
          <Route path="/admin/productos/:id" element={<AdminProductPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
