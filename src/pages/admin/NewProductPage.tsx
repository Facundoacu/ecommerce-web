// PANEL: nuevo producto. Se crea con una primera variante (la que tiene precio y stock);
// después se lleva al detalle para cargarle las imágenes.
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { Button, Field, FormError } from '../../components/ui';
import type { Category, ProductDetail } from '../../types';

export function NewProductPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiFetch<Category[]>('/categories').then(setCategories).catch(() => setCategories([]));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const text = (name: string) => String(f.get(name) ?? '').trim();
    setSending(true);
    setError(null);
    try {
      const product = await apiFetch<ProductDetail>('/products', {
        method: 'POST',
        body: JSON.stringify({
          name: text('name'),
          description: text('description') || undefined,
          brand: text('brand') || undefined,
          categoryId: text('categoryId') || undefined,
          variants: [
            {
              sku: text('sku').toUpperCase(),
              name: text('variantName') || 'Único',
              price: Number(f.get('price')),
              stock: Number(f.get('stock')),
            },
          ],
        }),
      });
      navigate(`/admin/productos/${product.id}`, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  }

  return (
    <div className="anim-enter mx-auto flex w-full max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link to="/admin" className="self-start text-sm text-muted transition-colors duration-150 hover:text-ink">
          ‹ Volver al panel
        </Link>
        <h1 className="font-display text-4xl">Nuevo producto</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-8">
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 font-medium">Producto</legend>
          <Field label="Nombre" name="name" required minLength={2} placeholder="Mate imperial de calabaza" />
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Descripción</span>
            <textarea
              name="description"
              rows={3}
              className="rounded-control border border-line bg-raised px-3 py-2.5 text-sm outline-none transition-colors duration-150 focus:border-accent"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Marca" name="brand" />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Categoría</span>
              <select
                name="categoryId"
                defaultValue=""
                className="h-11 rounded-control border border-line bg-raised px-3 text-sm outline-none focus:border-accent"
              >
                <option value="">Sin categoría</option>
                {categories.flatMap((c) => [
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>,
                  ...c.children.map((child) => (
                    <option key={child.id} value={child.id}>
                      — {child.name}
                    </option>
                  )),
                ])}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 font-medium">Primera variante</legend>
          <p className="text-sm text-muted">Lo que realmente se compra. Después podés agregar más (talles, sabores, colores).</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SKU" name="sku" required placeholder="MATE-IMP-NEG" hint="Mayúsculas, números y guiones." />
            <Field label="Nombre de la variante" name="variantName" placeholder="Negro" />
            <Field label="Precio" name="price" type="number" min={0} step="0.01" required placeholder="25000" />
            <Field label="Stock" name="stock" type="number" min={0} step={1} required defaultValue={0} />
          </div>
        </fieldset>

        <FormError>{error}</FormError>
        <Button type="submit" loading={sending} className="self-start">
          Crear y cargar imágenes
        </Button>
      </form>
    </div>
  );
}
