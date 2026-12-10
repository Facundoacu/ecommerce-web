// PANEL: órdenes de la tienda. Filtrar por estado y avanzar cada orden por su recorrido:
//   Pendiente -> Pagada -> En preparación -> Enviada -> Entregada   (o Cancelada en el camino)
// Las reglas de qué cambio está permitido las controla la API (ALLOWED_TRANSITIONS en orders.service):
// acá solo se ofrecen los botones que tienen sentido para cada estado.
import { useEffect, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { AdminTabs } from '../../components/AdminTabs';
import { Button, FormError } from '../../components/ui';
import type { AdminOrder, OrderStatus, Paginated } from '../../types';
import { formatPrice } from '../../utils/format';
import { formatDate, ORDER_STATUS } from '../../utils/orders';

// Próximo paso "normal" de cada estado (el botón principal de la tarjeta)
const NEXT_STEP: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  PENDING: { to: 'PAID', label: 'Marcar pagada' }, // ej. una transferencia confirmada a mano
  PAID: { to: 'PREPARING', label: 'Empezar preparación' },
  PREPARING: { to: 'SHIPPED', label: 'Marcar enviada' },
  SHIPPED: { to: 'DELIVERED', label: 'Marcar entregada' },
};
const CANCELLABLE: OrderStatus[] = ['PENDING', 'PAID', 'PREPARING'];

const FILTERS: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'PAID', label: 'Pagadas' },
  { value: 'PREPARING', label: 'En preparación' },
  { value: 'SHIPPED', label: 'Enviadas' },
  { value: 'DELIVERED', label: 'Entregadas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

const PAYMENT_LABEL: Record<AdminOrder['payments'][number]['status'], string> = {
  PENDING: 'Pago en proceso',
  APPROVED: 'Pago aprobado',
  REJECTED: 'Pago rechazado',
  REFUNDED: 'Pago devuelto',
  CANCELLED: 'Pago cancelado',
};

export function AdminOrdersPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as OrderStatus | '';

  const [response, setResponse] = useState<{ key: string; orders?: AdminOrder[]; error?: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loading = response?.key !== status;
  const orders = loading ? null : response?.orders;
  const error = loading ? null : response?.error;

  useEffect(() => {
    const query = new URLSearchParams({ limit: '50' });
    if (status) query.set('status', status);
    apiFetch<Paginated<AdminOrder>>(`/orders?${query}`)
      .then((res) => setResponse({ key: status, orders: res.data }))
      .catch((err: Error) => setResponse({ key: status, error: err.message }));
  }, [status]);

  async function changeStatus(order: AdminOrder, to: OrderStatus) {
    setBusy(order.id);
    setActionError(null);
    setConfirmCancel(null);
    try {
      const updated = await apiFetch<AdminOrder>(`/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: to }),
      });
      // La respuesta no trae el cliente: se conserva el que ya teníamos y se actualiza el resto
      setResponse((prev) =>
        prev?.orders
          ? { ...prev, orders: prev.orders.map((o) => (o.id === order.id ? { ...o, ...updated, user: o.user } : o)) }
          : prev,
      );
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-enter flex flex-col gap-6">
        <div>
          <h1 className="font-display text-4xl">Panel</h1>
          <p className="mt-2 text-muted">Las compras de la tienda y su estado.</p>
        </div>
        <AdminTabs />
      </div>

      {/* Filtro por estado (queda en la URL: ?status=PAID) */}
      <nav aria-label="Filtrar por estado" className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((f) => {
          const active = f.value === status;
          return (
            <button
              key={f.value || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => setParams(f.value ? { status: f.value } : {})}
              className={`h-9 shrink-0 rounded-control border px-4 text-sm font-medium transition-colors duration-150 active:scale-[0.97] ${
                active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-raised text-muted hover:border-ink/30 hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </nav>

      <FormError>{actionError}</FormError>
      {loading && <p className="text-muted">Cargando órdenes…</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {orders?.length === 0 && (
        <p className="rounded-card border border-dashed border-line p-12 text-center text-muted">
          {status ? 'No hay órdenes en este estado.' : 'Todavía no entró ninguna compra.'}
        </p>
      )}

      <ul key={status} className="flex flex-col gap-4">
        {orders?.map((order, index) => {
          const badge = ORDER_STATUS[order.status];
          const next = NEXT_STEP[order.status];
          const payment = order.payments[0];
          const a = order.shippingAddress;
          return (
            <li key={order.id} style={{ '--i': index } as CSSProperties} className="anim-item rounded-card border border-line bg-raised p-5">
              {/* Encabezado: número, estado y fecha */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium">Orden #{order.orderNumber}</span>
                  <span className={`rounded-control px-2.5 py-1 text-xs font-semibold ${badge.className}`}>{badge.label}</span>
                  {payment && <span className="text-xs text-muted">{PAYMENT_LABEL[payment.status]}</span>}
                </div>
                <span className="text-sm text-muted">{formatDate(order.createdAt)}</span>
              </div>

              {/* Cliente, envío y productos */}
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="font-medium">
                    {order.user.firstName} {order.user.lastName}
                  </p>
                  <p className="text-muted">{order.user.email}</p>
                  {a && (
                    <p className="mt-2 text-muted">
                      {a.street} {a.number}
                      {a.apartment ? `, ${a.apartment}` : ''} · {a.city}, {a.province} ({a.postalCode})
                      {a.notes && <span className="block italic">“{a.notes}”</span>}
                    </p>
                  )}
                </div>
                <ul className="flex flex-col gap-1 text-muted">
                  {order.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-4 tabular-nums">
                      <span>
                        {i.quantity} × {i.productName} ({i.variantName})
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
              </div>

              {/* Total y acciones */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <span className="font-semibold tabular-nums">Total {formatPrice(order.total)}</span>
                <div className="flex gap-2">
                  {CANCELLABLE.includes(order.status) && (
                    <Button
                      variant={confirmCancel === order.id ? 'danger' : 'ghost'}
                      disabled={busy === order.id}
                      onClick={() => (confirmCancel === order.id ? changeStatus(order, 'CANCELLED') : setConfirmCancel(order.id))}
                      onBlur={() => setConfirmCancel(null)}
                    >
                      {confirmCancel === order.id ? '¿Cancelar y devolver stock?' : 'Cancelar'}
                    </Button>
                  )}
                  {next && (
                    <Button loading={busy === order.id} onClick={() => changeStatus(order, next.to)}>
                      {next.label}
                    </Button>
                  )}
                </div>
              </div>
              {order.status === 'PAID' && confirmCancel === order.id && (
                <p className="mt-2 text-right text-xs text-muted">La orden ya está pagada: la devolución del dinero se hace desde Mercado Pago.</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
