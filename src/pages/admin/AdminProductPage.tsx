// PANEL: un producto. Por ahora, su información básica y el gestor de imágenes.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { ImageManager } from '../../components/ImageManager';
import type { ProductDetail } from '../../types';
import { formatPrice } from '../../utils/format';

export function AdminProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  // useCallback: la misma función entre dibujos, así el efecto no se repite sin motivo
  const load = useCallback(() => {
    apiFetch<ProductDetail>(`/products/${id}`)
      .then(setProduct)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  useEffect(load, [load]);

  if (error) return <p role="alert" className="py-24 text-center text-red-700">{error}</p>;
  if (!product) return <p className="py-24 text-center text-muted">Cargando…</p>;

  return (
    <div className="flex flex-col gap-10">
      <div className="anim-enter flex flex-col gap-3">
        <Link to="/admin" className="self-start text-sm text-muted transition-colors duration-150 hover:text-ink">
          ‹ Volver al panel
        </Link>
        <h1 className="font-display text-4xl">{product.name}</h1>
        <p className="text-muted">
          {[product.brand, product.category?.name].filter(Boolean).join(' · ') || 'Sin categoría'}
          {!product.isActive && ' · Desactivado'}
        </p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {product.variants.map((v) => (
            <li key={v.id} className="rounded-control border border-line bg-raised px-3 py-1.5 tabular-nums">
              {v.name} · {formatPrice(v.price)} · {v.stock} u.
            </li>
          ))}
        </ul>
      </div>

      <ImageManager productId={product.id} productName={product.name} images={product.images} onChange={load} />

      <Link to={`/producto/${product.slug}`} className="self-start text-sm font-medium text-accent underline underline-offset-4">
        Ver en la tienda
      </Link>
    </div>
  );
}
