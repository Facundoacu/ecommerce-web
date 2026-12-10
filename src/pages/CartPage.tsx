// CARRITO: lo que el cliente va a comprar. Cambiar cantidades, quitar y seguir al checkout.
import { useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../cart/CartContext';
import { OrderSummary } from '../components/OrderSummary';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { FormError } from '../components/ui';
import type { CartItem } from '../types';
import { formatPrice } from '../utils/format';

export function CartPage() {
  const { cart, setQuantity, remove } = useCart();
  const [busyItem, setBusyItem] = useState<string | null>(null); // ítem que se está actualizando
  const [optimistic, setOptimistic] = useState<{ itemId: string; quantity: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const notice = (useLocation().state as { notice?: string } | null)?.notice; // aviso de "Volver a comprar"

  // ACTUALIZACIÓN OPTIMISTA: la cantidad nueva se muestra AL INSTANTE (sin esperar a la API) y
  // el número rueda con su animación. Si la API la rechaza (ej. falta de stock), al limpiar
  // "optimistic" vuelve sola al valor real del carrito, y se muestra el error.
  async function run(itemId: string, action: () => Promise<void>, nextQuantity?: number) {
    setBusyItem(itemId);
    setError(null);
    if (nextQuantity !== undefined) setOptimistic({ itemId, quantity: nextQuantity });
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyItem(null);
      setOptimistic(null);
    }
  }

  if (!cart) return <p className="py-24 text-center text-muted">Cargando carrito…</p>;

  if (cart.items.length === 0) {
    return (
      <div className="anim-enter py-24 text-center">
        <h1 className="font-display text-4xl">Tu carrito está vacío</h1>
        <p className="mt-3 text-muted">Cuando agregues productos, van a aparecer acá.</p>
        <Link
          to="/"
          className="mt-8 inline-flex h-11 items-center rounded-control bg-accent px-6 text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]"
        >
          Ver productos
        </Link>
      </div>
    );
  }

  const unavailable = cart.items.some((i) => !i.available);

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-enter">
        <h1 className="font-display text-4xl sm:text-5xl">Carrito</h1>
        <p className="mt-3 text-muted">
          {cart.itemCount} {cart.itemCount === 1 ? 'producto' : 'productos'}
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex flex-col gap-4">
          <ul className="divide-y divide-line rounded-card border border-line bg-raised">
            {cart.items.map((item, index) => (
              <CartRow
                key={item.id}
                item={item}
                index={index}
                busy={busyItem === item.id}
                quantity={optimistic?.itemId === item.id ? optimistic.quantity : item.quantity}
                onQuantity={(q) => run(item.id, () => setQuantity(item.id, q), q)}
                onRemove={() => run(item.id, () => remove(item.id))}
              />
            ))}
          </ul>
          {notice && <p className="rounded-control bg-accent-soft px-3 py-2.5 text-sm text-accent">{notice}</p>}
          <FormError>{error}</FormError>
        </div>

        <OrderSummary subtotal={Number(cart.total)}>
          {unavailable && (
            <p className="text-sm text-red-700">Hay productos sin stock suficiente. Ajustá las cantidades o quitalos.</p>
          )}
          {unavailable ? (
            <span className="inline-flex h-12 items-center justify-center rounded-control bg-sunken text-sm font-medium text-muted">
              Continuar compra
            </span>
          ) : (
            <Link
              to="/checkout"
              className="inline-flex h-12 items-center justify-center rounded-control bg-accent text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]"
            >
              Continuar compra
            </Link>
          )}
          <Link to="/" className="text-center text-sm text-muted underline underline-offset-4 hover:text-ink">
            Seguir comprando
          </Link>
        </OrderSummary>
      </div>
    </div>
  );
}

function CartRow({
  item,
  index,
  busy,
  quantity,
  onQuantity,
  onRemove,
}: {
  item: CartItem;
  index: number;
  busy: boolean;
  quantity: number; // la que se muestra (puede ser la optimista, antes de que responda la API)
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { variant } = item;
  const image = variant.product.images[0];
  const maxed = quantity >= Math.min(variant.stock, 99);

  return (
    <li style={{ '--i': index } as CSSProperties} className="anim-item flex gap-4 p-4">
      <Link to={`/producto/${variant.product.slug}`} className="h-24 w-20 shrink-0 overflow-hidden rounded-control bg-sunken">
        {image ? (
          <img src={image.url} alt={image.alt ?? variant.product.name} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display grid h-full place-items-center text-2xl text-muted/40">
            {variant.product.name[0]}
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/producto/${variant.product.slug}`} className="line-clamp-2 font-medium hover:text-accent">
              {variant.product.name}
            </Link>
            <p className="text-sm text-muted">{variant.name}</p>
          </div>
          <p className="shrink-0 font-semibold tabular-nums">{formatPrice(item.subtotal)}</p>
        </div>

        {!item.available && (
          <p className="text-sm text-red-700">
            {variant.stock === 0 ? 'Sin stock' : `Solo quedan ${variant.stock}`}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          {/* Selector de cantidad: − número + */}
          <div className="flex items-center rounded-control border border-line" aria-busy={busy || undefined}>
            {/* Mientras se guarda, los botones ignoran clics extra pero NO cambian de aspecto
                (apagarlos un instante se ve como un parpadeo). Solo se apagan en los límites. */}
            <StepButton label="Restar uno" disabled={quantity <= 1} onClick={() => !busy && onQuantity(quantity - 1)}>
              −
            </StepButton>
            {/* El número rueda al cambiar (sube o baja según el sentido) */}
            <span className="grid w-9 place-items-center text-sm">
              <AnimatedNumber value={quantity} />
            </span>
            <StepButton label="Sumar uno" disabled={maxed} onClick={() => !busy && onQuantity(quantity + 1)}>
              +
            </StepButton>
          </div>
          <button
            type="button"
            onClick={() => !busy && onRemove()}
            className="text-sm text-muted underline-offset-4 transition-colors duration-150 hover:text-red-700 hover:underline"
          >
            Quitar
          </button>
        </div>
      </div>
    </li>
  );
}

function StepButton(props: { label: string; disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="grid h-9 w-9 place-items-center text-lg text-muted transition-[color,transform] duration-150 hover:text-ink active:scale-90 disabled:pointer-events-none disabled:opacity-35"
    >
      {props.children}
    </button>
  );
}
