// DETALLE DEL PRODUCTO: galería a la izquierda, información y compra a la derecha.
// Los datos salen de GET /products/slug/:slug (solo productos y variantes activos).
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { ProductGallery } from '../components/ProductGallery';
import { RelatedProducts } from '../components/RelatedProducts';
import { Button } from '../components/ui';
import type { ProductDetail, StoreSettings } from '../types';
import { formatPrice } from '../utils/format';

export function ProductPage() {
  const { slug } = useParams(); // /producto/mate-imperial -> "mate-imperial"
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [response, setResponse] = useState<{ slug: string; product?: ProductDetail; error?: string } | null>(null);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  // Configuración de la tienda: para mostrar las condiciones de envío
  useEffect(() => {
    apiFetch<StoreSettings>('/store-settings').then(setSettings).catch(() => setSettings(null));
  }, []);

  const loading = response?.slug !== slug;
  const product = loading ? null : response?.product;
  const error = loading ? null : response?.error;

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<ProductDetail>(`/products/slug/${slug}`, { signal: controller.signal })
      .then((product) => setResponse({ slug: slug!, product }))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setResponse({ slug: slug!, error: err.message });
      });
    return () => controller.abort();
  }, [slug]);

  // La variante elegida; si todavía no eligió, la primera con stock (o la primera).
  const variants = product?.variants ?? [];
  const selected =
    variants.find((v) => v.id === variantId) ?? variants.find((v) => v.stock > 0) ?? variants[0];

  async function addToCart() {
    if (!selected) return;
    // Sin sesión: a ingresar, y después vuelve a este producto
    if (!user) {
      navigate('/ingresar', { state: { from: location.pathname } });
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await add(selected.id); // actualiza también el contador del encabezado
      setFeedback({ ok: true, text: 'Agregado al carrito.' });
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <ProductSkeleton />;
  if (error || !product) {
    return (
      <div className="anim-enter py-24 text-center">
        <h1 className="font-display text-3xl">Producto no encontrado</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link to="/" className="mt-6 inline-block text-sm font-medium text-accent underline underline-offset-4">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const meta = [product.brand, product.category?.name].filter(Boolean).join(' · ');
  const discount =
    selected?.compareAtPrice && Number(selected.compareAtPrice) > Number(selected.price)
      ? Math.round((1 - Number(selected.price) / Number(selected.compareAtPrice)) * 100)
      : null;

  return (
    <div className="flex flex-col gap-6 pb-4">
      <Link to="/" className="self-start text-sm text-muted transition-colors duration-150 hover:text-ink">
        ‹ Productos
      </Link>

      {/* 1 columna en celular; desde lg, galería y datos lado a lado. items-start + sticky: los datos
          quedan a la vista mientras se recorren las fotos */}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-14">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="anim-enter flex flex-col gap-6 lg:sticky lg:top-24">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl">{product.name}</h1>
            {meta && <p className="mt-3 text-muted">{meta}</p>}
          </div>

          {selected && (
            <p className="flex items-baseline gap-3 tabular-nums">
              <span className="text-3xl font-semibold">{formatPrice(selected.price)}</span>
              {discount && (
                <>
                  <span className="text-muted line-through">{formatPrice(selected.compareAtPrice!)}</span>
                  <span className="rounded-control bg-accent px-2 py-0.5 text-xs font-semibold text-on-accent">−{discount}%</span>
                </>
              )}
            </p>
          )}

          {/* Selector de variante: solo si hay más de una */}
          {variants.length > 1 && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-sm font-medium">Variante</legend>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const active = v.id === selected?.id;
                  const empty = v.stock === 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setVariantId(v.id);
                        setFeedback(null);
                      }}
                      className={`h-10 rounded-control border px-4 text-sm font-medium transition-colors duration-150 active:scale-[0.97] ${
                        active
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line bg-raised text-ink hover:border-ink/30'
                      } ${empty ? 'text-muted line-through decoration-1' : ''}`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="flex flex-col gap-3">
            <Button onClick={addToCart} loading={adding} disabled={!selected || selected.stock === 0} className="h-12 w-full sm:w-auto sm:min-w-64">
              {selected?.stock === 0 ? 'Sin stock' : 'Agregar al carrito'}
            </Button>
            {selected && selected.stock > 0 && selected.stock <= 5 && (
              <p className="text-sm text-muted">Quedan {selected.stock === 1 ? '1 unidad' : `${selected.stock} unidades`}.</p>
            )}
            {/* aria-live: el lector de pantalla anuncia el resultado sin mover el foco */}
            <p aria-live="polite" className={`min-h-5 text-sm ${feedback?.ok ? 'text-accent' : 'text-red-700'}`}>
              {feedback && (
                <span className="anim-enter inline-block">
                  {feedback.text}{' '}
                  {feedback.ok && (
                    <Link to="/carrito" className="font-medium underline underline-offset-4">
                      Ver carrito
                    </Link>
                  )}
                </span>
              )}
            </p>
          </div>

          {/* Condiciones de envío y pago: lo que el cliente pregunta antes de comprar */}
          <ul className="flex flex-col gap-3 rounded-card border border-line bg-raised p-4 text-sm">
            {settings && (
              <li className="flex items-start gap-3">
                <InfoIcon d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
                <span>{shippingText(settings)}</span>
              </li>
            )}
            <li className="flex items-start gap-3">
              <InfoIcon d="M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z" />
              <span>
                Pagás con <strong className="font-medium">Mercado Pago</strong>: tarjeta, débito o dinero en cuenta. La tienda nunca ve los datos de tu tarjeta.
              </span>
            </li>
          </ul>

          {product.description && (
            <div className="border-t border-line pt-6">
              <h2 className="mb-2 font-medium">Descripción</h2>
              <p className="max-w-prose whitespace-pre-line text-pretty leading-relaxed text-muted">{product.description}</p>
            </div>
          )}
        </div>
      </div>

      {product.category && <RelatedProducts categorySlug={product.category.slug} excludeId={product.id} />}
    </div>
  );
}

// Texto de envío según la configuración de la tienda
function shippingText(settings: StoreSettings) {
  const cost = Number(settings.shippingCost);
  const threshold = settings.freeShippingThreshold ? Number(settings.freeShippingThreshold) : null;
  if (cost === 0) return 'Envío gratis.';
  if (threshold !== null) return `Envío gratis en compras desde ${formatPrice(threshold)}. Si no, ${formatPrice(cost)}.`;
  return `Envío: ${formatPrice(cost)}.`;
}

function InfoIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse gap-10 pt-11 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
      <div className="aspect-[4/5] rounded-card bg-sunken" />
      <div className="flex flex-col gap-4">
        <div className="h-12 w-3/4 rounded bg-sunken" />
        <div className="h-4 w-1/3 rounded bg-sunken" />
        <div className="h-8 w-1/4 rounded bg-sunken" />
        <div className="h-12 w-64 rounded-control bg-sunken" />
      </div>
    </div>
  );
}
