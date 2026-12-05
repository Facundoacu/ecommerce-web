// Ícono del carrito con la cantidad de productos.
// Cuando la cantidad cambia, el número rueda como un cuentakilómetros (feedback de que se agregó algo).
import { Link } from 'react-router-dom';
import { useCart } from '../cart/CartContext';
import { AnimatedNumber } from './AnimatedNumber';

export function CartButton() {
  const { count } = useCart();
  return (
    <Link
      to="/carrito"
      aria-label={`Carrito, ${count} ${count === 1 ? 'producto' : 'productos'}`}
      className="relative grid h-10 w-10 place-items-center rounded-control text-muted transition-colors duration-150 hover:text-ink"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 7h12l-1 12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7Z" />
        <path d="M9 7V6a3 3 0 0 1 6 0v1" />
      </svg>
      {count > 0 && (
        // El globito queda montado y solo el número "rueda" al cambiar (AnimatedNumber)
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-on-accent">
          {count > 99 ? '99+' : <AnimatedNumber value={count} />}
        </span>
      )}
    </Link>
  );
}
