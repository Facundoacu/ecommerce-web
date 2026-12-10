// LAYOUT: el "marco" que se repite en todas las páginas (encabezado, contenido y pie).
// <Outlet /> es el hueco donde React Router pone la página actual.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { StoreSettings } from '../types';
import { CartButton } from './CartButton';
import { ThemeSwitcher } from './ThemeSwitcher';

export function Layout() {
  // El nombre de la tienda sale de la API (StoreSettings): la página sirve para cualquier rubro.
  const [store, setStore] = useState<StoreSettings | null>(null);

  useEffect(() => {
    apiFetch<StoreSettings>('/store-settings').then(setStore).catch(() => setStore(null));
  }, []);

  const storeName = store?.name ?? 'Tienda';
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      {/* sticky top-0: el encabezado queda fijo arriba al hacer scroll */}
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            {store?.logoUrl ? (
              <img src={store.logoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
            ) : (
              // Monograma: la inicial de la tienda, en la tipografía de títulos del tema
              <span className="font-display grid h-8 w-8 place-items-center rounded-control bg-accent text-sm text-on-accent">
                {storeName[0]}
              </span>
            )}
            {/* En celular solo se ve el monograma: el espacio del encabezado es para la navegación */}
            <span className="font-display sr-only text-lg sm:not-sr-only">{storeName}</span>
          </Link>

          <nav className="flex items-center gap-1 text-sm font-medium">
            {/* NavLink sabe si su ruta es la actual: así se marca la sección activa */}
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `hidden rounded-control px-3 py-2 transition-colors duration-150 sm:inline ${
                  isActive ? 'text-ink' : 'text-muted hover:text-ink'
                }`
              }
            >
              Productos
            </NavLink>

            {/* Panel solo para el admin */}
            {user?.role === 'ADMIN' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `rounded-control px-2 py-2 transition-colors duration-150 sm:px-3 ${
                    isActive ? 'text-ink' : 'text-muted hover:text-ink'
                  }`
                }
              >
                Panel
              </NavLink>
            )}

            {/* Con sesión: el nombre y "Salir". Sin sesión: "Ingresar". */}
            {user ? (
              <div className="ml-1 flex items-center gap-0.5 border-l border-line pl-2 sm:ml-2 sm:gap-1 sm:pl-3">
                <NavLink
                  to="/mis-compras"
                  className={({ isActive }) =>
                    `rounded-control px-2 py-2 transition-colors duration-150 sm:px-3 ${
                      isActive ? 'text-ink' : 'text-muted hover:text-ink'
                    }`
                  }
                >
                  {/* Texto corto en celular, completo desde tablet */}
                  <span className="sm:hidden">Compras</span>
                  <span className="hidden sm:inline">Mis compras</span>
                </NavLink>
                <CartButton />
                <button
                  type="button"
                  onClick={logout}
                  title={`Salir (${user.firstName})`}
                  className="rounded-control px-2 py-2 text-muted transition-colors duration-150 hover:text-ink sm:px-3"
                >
                  Salir
                </button>
              </div>
            ) : (
              <Link
                to="/ingresar"
                className="ml-2 rounded-control bg-accent px-4 py-2 text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]"
              >
                Ingresar
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* flex-1: el contenido ocupa todo el espacio libre, así el pie queda siempre abajo */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>
            © {new Date().getFullYear()} {storeName}
          </span>
          <ThemeSwitcher />
        </div>
      </footer>
    </div>
  );
}
