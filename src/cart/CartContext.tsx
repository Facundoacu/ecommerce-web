// CARRITO compartido por toda la app (como la sesión): el ícono del encabezado, la página del
// carrito y el botón "Agregar" del producto leen y cambian el MISMO estado.
// La fuente de verdad es la API: después de cada cambio, la API devuelve el carrito actualizado.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Cart } from '../types';

interface CartValue {
  cart: Cart | null;
  count: number;
  refresh: () => Promise<void>;
  add: (variantId: string, quantity?: number) => Promise<void>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
}

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);

  const refresh = useCallback(async () => {
    setCart(await apiFetch<Cart>('/cart'));
  }, []);

  // Con sesión: se trae el carrito. Al salir: se olvida (el carrito es de cada usuario).
  useEffect(() => {
    if (!user) return;
    apiFetch<Cart>('/cart')
      .then(setCart)
      .catch(() => setCart(null));
    return () => setCart(null);
  }, [user]);

  // Cada acción devuelve el carrito completo actualizado (así lo diseñamos en la API)
  const add = useCallback(async (variantId: string, quantity = 1) => {
    setCart(await apiFetch<Cart>('/cart/items', { method: 'POST', body: JSON.stringify({ variantId, quantity }) }));
  }, []);

  const setQuantity = useCallback(async (itemId: string, quantity: number) => {
    setCart(await apiFetch<Cart>(`/cart/items/${itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }));
  }, []);

  const remove = useCallback(async (itemId: string) => {
    setCart(await apiFetch<Cart>(`/cart/items/${itemId}`, { method: 'DELETE' }));
  }, []);

  const value = useMemo(
    () => ({ cart, count: cart?.itemCount ?? 0, refresh, add, setQuantity, remove }),
    [cart, refresh, add, setQuantity, remove],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- el hook vive junto a su Provider
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart tiene que usarse dentro de <CartProvider>');
  return ctx;
}
