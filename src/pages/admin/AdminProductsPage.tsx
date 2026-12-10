// PANEL: lista de productos con su foto, precio y stock, y acceso a editar sus imágenes.
import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { AdminTabs } from '../../components/AdminTabs';
import type { Paginated, ProductListItem } from '../../types';
import { formatPrice } from '../../utils/format';

export function AdminProductsPage() {
  const [products, setProducts] = useState<ProductListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Paginated<ProductListItem>>('/products?limit=100&sort=newest')
      .then((res) => setProducts(res.data))
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <div className="anim-enter flex flex-col gap-6">
        <div>
          <h1 className="font-display text-4xl">Panel</h1>
          <p className="mt-2 text-muted">Productos de la tienda y sus imágenes.</p>
        </div>
        <AdminTabs />
      </div>

      <div className="flex justify-end">
        <Link
          to="/admin/productos/nuevo"
          className="inline-flex h-11 items-center rounded-control bg-accent px-5 text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]"
        >
          Nuevo producto
        </Link>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!products && !error && <p className="text-muted">Cargando…</p>}
      {products?.length === 0 && (
        <p className="rounded-card border border-dashed border-line p-10 text-center text-muted">
          Todavía no hay productos. Creá el primero.
        </p>
      )}

      {products && products.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-raised">
          {products.map((product, index) => {
            const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
            const image = product.images[0];
            return (
              <li key={product.id} style={{ '--i': index } as CSSProperties} className="anim-item">
                <Link
                  to={`/admin/productos/${product.id}`}
                  className="flex items-center gap-4 px-4 py-3 transition-colors duration-150 hover:bg-sunken"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-control bg-sunken">
                    {image ? (
                      <img src={image.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="font-display grid h-full place-items-center text-xl text-muted/40">{product.name[0]}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{product.name}</p>
                    <p className="text-sm text-muted">
                      {product.images.length === 0 ? 'Sin imágenes' : product.category?.name ?? 'Sin categoría'}
                    </p>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    {product.variants[0] && <p className="font-semibold">{formatPrice(product.variants[0].price)}</p>}
                    <p className={stock === 0 ? 'text-red-700' : 'text-muted'}>{stock} en stock</p>
                  </div>
                  <span aria-hidden="true" className="text-muted">›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
