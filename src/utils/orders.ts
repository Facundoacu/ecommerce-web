import type { OrderStatus, StoreSettings } from '../types';

// Cómo se muestra cada estado de la orden: texto y estilo de la etiqueta.
export const ORDER_STATUS: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendiente de pago', className: 'bg-amber-100 text-amber-900' },
  PAID: { label: 'Pagada', className: 'bg-accent-soft text-accent' },
  PREPARING: { label: 'En preparación', className: 'bg-accent-soft text-accent' },
  SHIPPED: { label: 'Enviada', className: 'bg-accent-soft text-accent' },
  DELIVERED: { label: 'Entregada', className: 'bg-sunken text-ink' },
  CANCELLED: { label: 'Cancelada', className: 'bg-sunken text-muted line-through' },
};

// Estimación del envío para mostrar en el carrito. El monto REAL lo calcula la API al crear la orden
// (con la misma regla): el navegador nunca decide cuánto se cobra.
export function estimateShipping(subtotal: number, settings: StoreSettings | null) {
  if (!settings) return null;
  const threshold = settings.freeShippingThreshold ? Number(settings.freeShippingThreshold) : null;
  if (threshold !== null && subtotal >= threshold) return { cost: 0, missingForFree: 0 };
  return { cost: Number(settings.shippingCost), missingForFree: threshold !== null ? threshold - subtotal : null };
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

// "22:42" si es hoy; si no, "10 dic, 22:42" (formato de 24 horas)
export function formatDeadline(iso: string) {
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat('es-AR', {
    ...(sameDay ? {} : { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}
