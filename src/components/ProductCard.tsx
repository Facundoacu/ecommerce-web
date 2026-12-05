// TARJETA DE PRODUCTO: se escribe una vez y se repite por cada producto.
// Recibe los datos por "props", como los parámetros de una función.
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { ProductListItem } from '../types';
import { formatPrice } from '../utils/format';

interface Props {
  product: ProductListItem;
  index: number; // posición en la grilla: define el orden de la entrada en cascada
}

export function ProductCard({ product, index }: Props) {
  const image = product.images[0];
  const cheapest = product.variants[0]; // la API las manda ordenadas por precio
  const hasManyPrices = new Set(product.variants.map((v) => v.price)).size > 1;
  const outOfStock = product.variants.length > 0 && product.variants.every((v) => v.stock === 0);

  const discount =
    cheapest?.compareAtPrice && Number(cheapest.compareAtPrice) > Number(cheapest.price)
      ? Math.round((1 - Number(cheapest.price) / Number(cheapest.compareAtPrice)) * 100)
      : null;

  const meta = [product.brand, product.category?.name].filter(Boolean).join(' · ');

  return (
    // anim-item + --i: entrada en cascada (index.css). La tarjeta NO se mueve al pasar el mouse:
    // se mueve la foto ADENTRO de su marco. Si se moviera la tarjeta, se escaparía del puntero.
    <Link
      to={`/producto/${product.slug}`}
      style={{ '--i': index } as CSSProperties}
      className="anim-item group flex flex-col gap-4"
    >
      {/* Marco de la foto: aspect-[4/5] (vertical, como las fotos de producto) y overflow-hidden
          para que el zoom no se salga del marco */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-sunken">
        {image ? (
          <img
            src={image.url}
            alt={image.alt ?? product.name}
            loading="lazy"
            // ZOOM CON ESPERA: si el cursor se queda quieto 400ms sobre la tarjeta, la foto se agranda
            // a 1.12 dentro de su marco (en 700ms). La espera va SOLO en el estado hover: al sacar
            // el mouse vuelve enseguida (300ms, sin demora). Pasar el mouse de largo no dispara nada.
            // [@media(hover:hover)]: solo con mouse; en celulares el "hover" se dispara al tocar.
            className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)]:group-hover:scale-[1.12] [@media(hover:hover)]:group-hover:duration-700 [@media(hover:hover)]:group-hover:delay-[400ms]"
          />
        ) : (
          // Sin foto: la inicial del producto, grande y tenue, en la tipografía del tema.
          // aria-hidden: es decoración; el nombre ya está escrito debajo.
          <div aria-hidden="true" className="grid h-full place-items-center">
            <span className="font-display text-8xl text-muted/25 transition-transform duration-500 ease-[var(--ease-out)] [@media(hover:hover)]:group-hover:scale-[1.03]">
              {product.name[0]}
            </span>
          </div>
        )}

        {(discount || outOfStock) && (
          <div className="absolute left-3 top-3 flex gap-1.5">
            {discount && (
              <span className="rounded-control bg-accent px-2.5 py-1 text-xs font-semibold text-on-accent tabular-nums">
                −{discount}%
              </span>
            )}
            {outOfStock && (
              <span className="rounded-control bg-ink/85 px-2.5 py-1 text-xs font-semibold text-surface">Sin stock</span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 px-0.5">
        {/* El nombre cambia al color de acento al pasar el mouse: confirma qué tarjeta está activa */}
        <h3 className="line-clamp-2 font-medium leading-snug transition-colors duration-150 group-hover:text-accent">
          {product.name}
        </h3>
        {meta && <p className="text-sm text-muted">{meta}</p>}

        {cheapest && (
          // tabular-nums: números de igual ancho, los precios se alinean entre tarjetas
          <p className="mt-1 flex items-baseline gap-2 tabular-nums">
            {hasManyPrices && <span className="text-sm text-muted">Desde</span>}
            <span className="font-semibold">{formatPrice(cheapest.price)}</span>
            {discount && (
              <span className="text-sm text-muted line-through">{formatPrice(cheapest.compareAtPrice!)}</span>
            )}
          </p>
        )}
      </div>
    </Link>
  );
}
