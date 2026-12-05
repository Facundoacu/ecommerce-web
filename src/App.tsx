// RUTAS: qué página se muestra según la URL.
// Todas van "dentro" del Layout, así comparten el encabezado y el pie.
import { Route, Routes } from 'react-router-dom';
import { RequireAdmin } from './auth/RequireAdmin';
import { Layout } from './components/Layout';
import { AdminProductPage } from './pages/admin/AdminProductPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { NewProductPage } from './pages/admin/NewProductPage';
import { CatalogPage } from './pages/CatalogPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { RegisterPage } from './pages/RegisterPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/producto/:slug" element={<ProductPage />} />
        <Route path="/ingresar" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Panel: solo admin. RequireAdmin decide si deja pasar a las rutas de adentro */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminProductsPage />} />
          <Route path="/admin/productos/nuevo" element={<NewProductPage />} />
          <Route path="/admin/productos/:id" element={<AdminProductPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
