// "También te puede interesar": hasta 4 productos de la misma categoría (sin el que se está viendo).
import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import type { Paginated, ProductListItem } from '../types';
import { ProductCard } from './ProductCard';

export function RelatedProducts({ categorySlug, excludeId }: { categorySlug: string; excludeId: string }) {
  const [products, setProducts] = useState<ProductListItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<Paginated<ProductListItem>>(`/products?category=${encodeURIComponent(categorySlug)}&limit=5`, {
      signal: controller.signal,
    })
      .then((res) => setProducts(res.data.filter((p) => p.id !== excludeId).slice(0, 4)))
      .catch(() => setProducts([]));
    return () => controller.abort();
  }, [categorySlug, excludeId]);

  if (products.length === 0) return null; // sin relacionados, la sección no se muestra

  return (
    <section className="flex flex-col gap-6 border-t border-line pt-12">
      <h2 className="font-display text-3xl">También te puede interesar</h2>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} />
        ))}
      </div>
    </section>
  );
}
