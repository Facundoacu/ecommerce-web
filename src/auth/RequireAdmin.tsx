// Protege las rutas del panel: si no hay sesión, manda a /ingresar; si no es admin, a la tienda.
// OJO: esto es solo comodidad visual. La seguridad real está en la API (los guards de NestJS):
// aunque alguien saltee esta pantalla, la API le responde 401/403.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function RequireAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="py-24 text-center text-muted">Verificando sesión…</p>;
  if (!user) return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <Outlet />;
}
