// Resumen de montos (subtotal, envío, total). Lo comparten el carrito y el checkout.
import { useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '../api/client';
import type { StoreSettings } from '../types';
import { estimateShipping } from '../utils/orders';
import { formatPrice } from '../utils/format';

// shippingCost: el envío REAL de una orden ya creada. Si no se pasa, se muestra una estimación.
export function OrderSummary({
  subtotal,
  shippingCost,
  children,
}: {
  subtotal: number;
  shippingCost?: number;
  children?: ReactNode;
}) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  useEffect(() => {
    apiFetch<StoreSettings>('/store-settings').then(setSettings).catch(() => setSettings(null));
  }, []);

  const shipping =
    shippingCost !== undefined ? { cost: shippingCost, missingForFree: null } : estimateShipping(subtotal, settings);
  const total = subtotal + (shipping?.cost ?? 0);

  return (
    <aside className="flex flex-col gap-4 rounded-card border border-line bg-raised p-6 lg:sticky lg:top-24">
      <h2 className="font-display text-2xl">Resumen</h2>
      <dl className="flex flex-col gap-2 text-sm tabular-nums">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Envío</dt>
          <dd>{!shipping ? '—' : shipping.cost === 0 ? 'Gratis' : formatPrice(shipping.cost)}</dd>
        </div>
        {/* Incentivo: cuánto falta para el envío gratis */}
        {shipping && shipping.cost > 0 && shipping.missingForFree !== null && (
          <p className="rounded-control bg-accent-soft px-3 py-2 text-xs text-accent">
            Te faltan {formatPrice(shipping.missingForFree)} para el envío gratis.
          </p>
        )}
        <div className="mt-2 flex justify-between border-t border-line pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>
      {children}
    </aside>
  );
}
