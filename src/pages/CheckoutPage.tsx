// CHECKOUT: dirección de envío -> se crea la orden -> se pide el link de pago -> Mercado Pago.
//   1) POST /orders                         crea la orden con lo que hay en el carrito (y descuenta stock)
//   2) POST /payments/orders/:id/checkout   pide a Mercado Pago el link de pago
//   3) window.location                      el cliente se va a pagar a la página de Mercado Pago
// El precio final lo calcula la API: el navegador solo manda la dirección.
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useCart } from '../cart/CartContext';
import { OrderSummary } from '../components/OrderSummary';
import { Button, Field, FormError } from '../components/ui';
import type { CheckoutResponse, Order } from '../types';

type Step = 'form' | 'order' | 'payment';

const STEP_TEXT: Record<Exclude<Step, 'form'>, string> = {
  order: 'Creando tu orden…',
  payment: 'Conectando con Mercado Pago…',
};

export function CheckoutPage() {
  const { cart, refresh } = useCart();
  const [step, setStep] = useState<Step>('form');
  const [error, setError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

  // Si se llega con el carrito vacío (y sin una orden en curso), no hay nada que pagar
  if (cart && cart.items.length === 0 && !pendingOrder && step === 'form') return <Navigate to="/carrito" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const text = (name: string) => String(f.get(name) ?? '').trim();
    setError(null);

    let order = pendingOrder;
    try {
      if (!order) {
        setStep('order');
        order = await apiFetch<Order>('/orders', {
          method: 'POST',
          body: JSON.stringify({
            shippingAddress: {
              street: text('street'),
              number: text('number'),
              apartment: text('apartment') || undefined,
              city: text('city'),
              province: text('province'),
              postalCode: text('postalCode'),
              notes: text('addressNotes') || undefined,
            },
          }),
        });
        setPendingOrder(order);
        void refresh(); // la API vació el carrito: se actualiza el contador del encabezado
      }

      setStep('payment');
      const { checkoutUrl } = await apiFetch<CheckoutResponse>(`/payments/orders/${order.id}/checkout`, {
        method: 'POST',
      });
      window.location.assign(checkoutUrl); // nos vamos a la página de Mercado Pago
    } catch (err) {
      setError((err as Error).message);
      setStep('form');
    }
  }

  const busy = step !== 'form';

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-enter flex flex-col gap-3">
        <Link to="/carrito" className="self-start text-sm text-muted transition-colors duration-150 hover:text-ink">
          ‹ Volver al carrito
        </Link>
        <h1 className="font-display text-4xl sm:text-5xl">Finalizar compra</h1>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <form id="checkout" onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* disabled en el fieldset: desactiva todos los campos de una vez mientras se procesa */}
          <fieldset disabled={busy || Boolean(pendingOrder)} className="flex flex-col gap-4 disabled:opacity-60">
            <legend className="mb-4 font-medium">Dirección de envío</legend>
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <Field label="Calle" name="street" autoComplete="address-line1" required minLength={2} />
              <Field label="Número" name="number" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Piso / depto. (opcional)" name="apartment" autoComplete="address-line2" />
              <Field label="Código postal" name="postalCode" autoComplete="postal-code" required pattern="[A-Za-z0-9]{4,8}" hint="Ej: 7000 o B7000ABC" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ciudad" name="city" autoComplete="address-level2" required minLength={2} />
              <Field label="Provincia" name="province" autoComplete="address-level1" required minLength={2} />
            </div>
            <Field label="Indicaciones para la entrega (opcional)" name="addressNotes" maxLength={200} />
          </fieldset>

          {pendingOrder && (
            <p className="rounded-control bg-accent-soft px-3 py-2.5 text-sm text-accent">
              La orden #{pendingOrder.orderNumber} ya está creada. Solo falta el pago.
            </p>
          )}
          <FormError>
            {error && (
              <>
                {error}
                {pendingOrder && (
                  <>
                    {' '}
                    También podés pagarla desde{' '}
                    <Link to="/mis-compras" className="underline underline-offset-2">
                      Mis compras
                    </Link>
                    .
                  </>
                )}
              </>
            )}
          </FormError>
        </form>

        <OrderSummary subtotal={Number(cart?.total ?? pendingOrder?.subtotal ?? 0)}>
          {/* form="checkout": el botón está fuera del <form>, pero lo envía igual */}
          <Button type="submit" form="checkout" loading={busy} className="h-12 w-full">
            {busy ? STEP_TEXT[step as Exclude<Step, 'form'>] : 'Pagar con Mercado Pago'}
          </Button>
          <p className="text-center text-xs text-muted">
            Vas a pagar en la página de Mercado Pago. La tienda nunca ve los datos de tu tarjeta.
          </p>
        </OrderSummary>
      </div>
    </div>
  );
}
