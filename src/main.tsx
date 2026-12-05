// Punto de entrada: monta la aplicación de React dentro del <div id="root"> de index.html.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import { AuthProvider } from './auth/AuthContext';
import { CartProvider } from './cart/CartContext';
import './theme'; // aplica el tema guardado antes de dibujar
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* BrowserRouter habilita las rutas (/producto/..., /carrito...) sin recargar la página */}
    <BrowserRouter>
      {/* AuthProvider: la sesión del usuario queda disponible en toda la app */}
      <AuthProvider>
        {/* CartProvider va adentro: necesita saber quién está logueado */}
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
