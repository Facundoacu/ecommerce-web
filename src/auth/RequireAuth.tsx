// Rutas que piden sesión (carrito, checkout, mis compras). Sin sesión -> a ingresar, y después vuelve.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="py-24 text-center text-muted">Verificando sesión…</p>;
  if (!user) return <Navigate to="/ingresar" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
