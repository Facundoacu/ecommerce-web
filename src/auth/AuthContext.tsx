// SESIÓN DEL USUARIO, compartida por toda la app.
//
// "Context" es la forma de React de compartir datos sin pasarlos de componente en componente:
// el <AuthProvider> envuelve la app y cualquier componente puede preguntar useAuth()
// para saber quién está logueado, iniciar sesión o salir.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiFetch, setUnauthorizedHandler, tokenStore } from '../api/client';
import type { LoginResponse, User } from '../types';

interface AuthValue {
  user: User | null;
  loading: boolean; // true mientras se verifica la sesión guardada al abrir la página
  login: (email: string, password: string) => Promise<User>;
  register: (data: { firstName: string; lastName: string; email: string; password: string }) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => tokenStore.get() !== null);

  const logout = useCallback(() => {
    tokenStore.set(null);
    setUser(null);
  }, []);

  // Al abrir la página: si hay un token guardado, se le pregunta a la API quién es (GET /auth/me).
  // Si el token venció, la API responde 401 y la sesión se cierra sola.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) return;
    apiFetch<User>('/auth/me')
      .then(setUser)
      .catch(logout)
      .finally(() => setLoading(false));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    tokenStore.set(res.accessToken);
    setUser(res.user);
    return res.user;
  }, []);

  // Registrarse y entrar directamente, sin pedir los datos dos veces.
  const register = useCallback(
    async (data: { firstName: string; lastName: string; email: string; password: string }) => {
      await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) });
      return login(data.email, data.password);
    },
    [login],
  );

  // useMemo: el objeto solo cambia cuando cambia algo de adentro (evita redibujos innecesarios)
  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- el hook vive junto a su Provider
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth tiene que usarse dentro de <AuthProvider>');
  return ctx;
}
