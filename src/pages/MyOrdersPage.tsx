// MIS COMPRAS: las órdenes del cliente.
//  - Pendiente y dentro del plazo: se puede pagar o cancelar (y se muestra hasta qué hora hay tiempo).
//  - Pendiente pero vencida, o cancelada: "Volver a comprar" carga los mismos productos en el carrito.
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useCart } from '../cart/CartContext';
import { Button, FormError } from '../components/ui';
import type { CheckoutResponse, Order, Paginated } from '../types';
import { formatPrice } from '../utils/format';
import { formatDate, formatDeadline, ORDER_STATUS } from '../utils/orders';

export function MyOrdersPage() {
  const { add } = useCart();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[] | null>(null);
  // Hora en que se cargaron las órdenes: con ella se decide qué orden pendiente ya venció.
  // (Leer la hora mientras se dibuja no está permitido en React: el resultado cambiaría en cada dibujo.)
  const [loadedAt, setLoadedAt] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    apiFetch<Paginated<Order>>('/orders/me?limit=50')
      .then((res) => {
        setOrders(res.data);
        setLoadedAt(Date.now());
      })
      .catch((err: Error) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  async function pay(order: Order) {
    setBusy(order.id);
    setError(null);
    try {
      const { checkoutUrl } = await apiFetch<CheckoutResponse>(`/payments/orders/${order.id}/checkout`, { method: 'POST' });
      window.location.assign(checkoutUrl);
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
      load(); // la orden pudo haber cambiado (por ejemplo, venció): se muestra su estado real
    }
  }

  async function cancel(order: Order) {
    setBusy(order.id);
    setError(null);
    try {
      await apiFetch(`/orders/me/${order.id}/cancel`, { method: 'POST' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
      load();
    }
  }

  // Vuelve a cargar en el carrito los mismos productos y cantidades. Lo que ya no se puede
  // (sin stock, desactivado o borrado) se saltea y se avisa.
  async function buyAgain(order: Order) {
    setBusy(order.id);
    setError(null);
    const skipped: string[] = [];
    for (const item of order.items) {
      if (!item.variantId) {
        skipped.push(item.productName);
        continue;
      }
      try {
        await add(item.variantId, item.quantity);
      } catch {
        skipped.push(item.productName);
      }
    }
    setBusy(null);
    if (skipped.length === order.items.length) {
      setError('Ninguno de esos productos está disponible ahora.');
      return;
    }
    navigate('/carrito', { state: skipped.length ? { notice: `No se pudieron agregar: ${skipped.join(', ')}.` } : null });
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="anim-enter font-display text-4xl sm:text-5xl">Mis compras</h1>
      <FormError>{error}</FormError>

      {!orders && !error && <p className="text-muted">Cargando…</p>}
      {orders?.length === 0 && (
        <div className="rounded-card border border-dashed border-line p-12 text-center">
          <p className="text-muted">Todavía no hiciste ninguna compra.</p>
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-accent underline underline-offset-4">
            Ver productos
          </Link>
        </div>
      )}

      <ul className="flex flex-col gap-4">
        {orders?.map((order, index) => {
          // Vencida = pendiente pero ya pasó el plazo (la API la va a cancelar en su próxima revisión)
          const expired = order.status === 'PENDING' && order.payBefore != null && new Date(order.payBefore).getTime() < loadedAt;
          const status = expired
            ? { label: 'Plazo de pago vencido', className: 'bg-sunken text-muted' }
            : ORDER_STATUS[order.status];
          const canPay = order.status === 'PENDING' && !expired;
          const canBuyAgain = order.status === 'CANCELLED' || expired;

          return (
            <li key={order.id} style={{ '--i': index } as CSSProperties} className="anim-item rounded-card border border-line bg-raised p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-medium">Orden #{order.orderNumber}</span>
                  <span className={`rounded-control px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
                </div>
                <span className="text-sm text-muted">{formatDate(order.createdAt)}</span>
              </div>

              <ul className="mt-3 flex flex-col gap-1 text-sm text-muted">
                {order.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-4 tabular-nums">
                    <span>
                      {i.quantity} × {i.productName} <span className="text-muted/70">({i.variantName})</span>
                    </span>
                    <span>{formatPrice(Number(i.unitPrice) * i.quantity)}</span>
                  </li>
                ))}
                {Number(order.shippingCost) > 0 && (
                  <li className="flex justify-between gap-4 tabular-nums">
                    <span>Envío</span>
                    <span>{formatPrice(order.shippingCost)}</span>
                  </li>
                )}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex flex-col">
                  <span className="font-semibold tabular-nums">Total {formatPrice(order.total)}</span>
                  {canPay && order.payBefore && (
                    <span className="text-xs text-muted">Pagá antes de las {formatDeadline(order.payBefore)} para mantener tu reserva.</span>
                  )}
                </div>
                <div className="flex gap-2">
                  {canPay && (
                    <>
                      <Button variant="ghost" onClick={() => cancel(order)} disabled={busy === order.id}>
                        Cancelar
                      </Button>
                      <Button onClick={() => pay(order)} loading={busy === order.id}>
                        Pagar
                      </Button>
                    </>
                  )}
                  {canBuyAgain && (
                    <Button variant="secondary" onClick={() => buyAgain(order)} loading={busy === order.id}>
                      Volver a comprar
                    </Button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
