// Cliente de la API: UNA sola función para hablar con el backend.
// La URL base, el token y el manejo de errores están en un solo lugar.

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const TOKEN_KEY = 'tienda-token';

// ---------- Token de sesión ----------
// Se guarda en localStorage para que la sesión sobreviva al recargar la página.
// (En producción se suele usar una cookie httpOnly, que JavaScript no puede leer; lo vemos en el deploy.)
export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string | null) => {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // sin localStorage la sesión dura hasta recargar
    }
  },
};

// Si la API responde 401 (token vencido o inválido), se avisa a quien esté escuchando (AuthProvider)
// para cerrar la sesión. Así ninguna pantalla tiene que acordarse de hacerlo.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

// Error con el código HTTP, para distinguir un 404 de un 401 en las pantallas.
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const isForm = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      // Con FormData (archivos) NO se pone Content-Type: el navegador lo arma solo con el "boundary".
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // fetch NO lanza error con 400/404/500: hay que revisar response.ok a mano.
  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized?.();
    const body = await response.json().catch(() => null);
    // Nest manda { message: "texto" } o { message: ["error 1", "error 2"] } (validaciones del DTO)
    const message = Array.isArray(body?.message) ? body.message.join('. ') : body?.message;
    throw new ApiError(response.status, message ?? 'Ocurrió un error inesperado');
  }

  // 204 No Content: no hay cuerpo para leer
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
