// MIS COMPRAS: las órdenes del cliente. Las pendientes se pueden pagar o cancelar desde acá.
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { Button, FormError } from '../components/ui';
import type { CheckoutResponse, Order, Paginated } from '../types';
import { formatPrice } from '../utils/format';
import { formatDate, ORDER_STATUS } from '../utils/orders';

export function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    apiFetch<Paginated<Order>>('/orders/me?limit=50')
      .then((res) => setOrders(res.data))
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
    }
  }

  async function cancel(order: Order) {
    setBusy(order.id);
    setError(null);
    try {
      await apiFetch(`/orders/me/${order.id}/cancel`, { method: 'POST' });
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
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
          const status = ORDER_STATUS[order.status];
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
                <span className="font-semibold tabular-nums">Total {formatPrice(order.total)}</span>
                {order.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => cancel(order)} disabled={busy === order.id}>
                      Cancelar
                    </Button>
                    <Button onClick={() => pay(order)} loading={busy === order.id}>
                      Pagar
                    </Button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
