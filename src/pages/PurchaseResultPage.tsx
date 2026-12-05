// RESULTADO DEL PAGO: a esta página vuelve Mercado Pago después de pagar.
// Mercado Pago agrega datos a la URL: ?status=approved&external_reference=<id de la orden>&...
// Pero el estado REAL lo decide la API (cuando recibe el webhook). Por eso se consulta la orden y,
// si todavía figura pendiente, se vuelve a consultar cada 2 segundos un rato.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

const POLL_MS = 2000;
const POLL_MAX = 15; // ~30 segundos

export function PurchaseResultPage() {
  const [params] = useSearchParams();
  const orderId = params.get('external_reference');
  const mpStatus = params.get('collection_status') ?? params.get('status'); // approved | pending | rejected | null

  const [order, setOrder] = useState<Order | null>(null);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let tries = 0;
    let timer: number | undefined;
    const load = () =>
      apiFetch<Order>(`/orders/me/${orderId}`)
        .then((o) => {
          setOrder(o);
          tries += 1;
          setAttempts(tries);
          // Mercado Pago dijo "aprobado" pero el webhook todavía no llegó: se espera un poco más
          if (o.status === 'PENDING' && mpStatus === 'approved' && tries < POLL_MAX) timer = window.setTimeout(load, POLL_MS);
        })
        .catch(() => setOrder(null));
    void load();
    return () => window.clearTimeout(timer);
  }, [orderId, mpStatus]);

  const paid = order && order.status !== 'PENDING' && order.status !== 'CANCELLED';
  const waiting = !paid && mpStatus === 'approved' && attempts < POLL_MAX;

  const view = paid
    ? { icon: 'ok' as const, title: '¡Gracias por tu compra!', text: 'Tu pago fue aprobado. Te avisamos cuando despachemos el pedido.' }
    : waiting
      ? { icon: 'wait' as const, title: 'Confirmando tu pago…', text: 'Mercado Pago lo aprobó; estamos terminando de registrarlo.' }
      : mpStatus === 'pending' || mpStatus === 'in_process'
        ? { icon: 'wait' as const, title: 'Pago en proceso', text: 'Cuando Mercado Pago lo acredite, tu orden pasa a pagada.' }
        : { icon: 'fail' as const, title: 'El pago no se completó', text: 'Podés intentarlo de nuevo desde Mis compras mientras la orden siga pendiente.' };

  return (
    <div className="anim-enter mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <StatusIcon kind={view.icon} />
      <h1 className="font-display mt-6 text-4xl">{view.title}</h1>
      <p className="mt-3 text-muted">{view.text}</p>

      {order && (
        <div className="mt-8 w-full rounded-card border border-line bg-raised p-5 text-left text-sm">
          <div className="flex justify-between font-medium">
            <span>Orden #{order.orderNumber}</span>
            <span className="tabular-nums">{formatPrice(order.total)}</span>
          </div>
          <ul className="mt-3 flex flex-col gap-1 text-muted">
            {order.items.map((i) => (
              <li key={i.id}>
                {i.quantity} × {i.productName} ({i.variantName})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 flex gap-3">
        <Link
          to="/mis-compras"
          className="inline-flex h-11 items-center rounded-control bg-accent px-5 text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]"
        >
          Ver mis compras
        </Link>
        <Link to="/" className="inline-flex h-11 items-center rounded-control border border-line bg-raised px-5 text-sm font-medium transition-colors duration-150 hover:border-ink/30">
          Seguir comprando
        </Link>
      </div>
    </div>
  );
}

// Ícono de estado. El tilde de "aprobado" se DIBUJA (el trazo avanza): es el momento de festejo
// de la compra, que pasa una vez; ahí sí vale una animación con personalidad.
function StatusIcon({ kind }: { kind: 'ok' | 'wait' | 'fail' }) {
  const colors = { ok: 'bg-accent text-on-accent', wait: 'bg-sunken text-muted', fail: 'bg-red-50 text-red-700' };
  return (
    <div className={`grid h-16 w-16 place-items-center rounded-full ${colors[kind]}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {kind === 'ok' && <path d="m5 12.5 4.5 4.5L19 7.5" pathLength={1} className="anim-draw" />}
        {kind === 'wait' && (
          <g className="origin-center animate-spin [animation-duration:2.4s]">
            <path d="M12 3a9 9 0 1 0 9 9" />
          </g>
        )}
        {kind === 'fail' && <path d="M7 7l10 10M17 7 7 17" />}
      </svg>
    </div>
  );
}
