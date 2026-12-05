// PÁGINA DEL CATÁLOGO: título, buscador, filtro por categoría y la grilla de productos.
// Toda pantalla que trae datos tiene 4 estados: cargando, error, vacío y con datos.
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { ProductCard } from '../components/ProductCard';
import type { Category, Paginated, ProductListItem } from '../types';

export function CatalogPage() {
  // Búsqueda y categoría viven en la URL (?search=mate&category=yerbas):
  // se puede compartir el link y el botón "atrás" funciona.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const key = `${search}|${category}`; // identifica "qué se pidió"

  const [categories, setCategories] = useState<Category[]>([]);
  const [response, setResponse] = useState<{
    key: string;
    result?: Paginated<ProductListItem>;
    error?: string;
  } | null>(null);

  // "Cargando" se CALCULA: si la respuesta guardada no es de lo que se pidió ahora, todavía no llegó.
  const loading = response?.key !== key;
  const result = loading ? null : response?.result;
  const error = loading ? null : response?.error;

  // Categorías: se piden una sola vez ([] = solo al montar la página)
  useEffect(() => {
    apiFetch<Category[]>('/categories')
      .then((list) => setCategories(list.filter((c) => c.isActive)))
      .catch(() => setCategories([]));
  }, []);

  // Productos: se piden de nuevo cada vez que cambia la búsqueda o la categoría
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ limit: '24' });
    if (search) query.set('search', search);
    if (category) query.set('category', category);

    apiFetch<Paginated<ProductListItem>>(`/products?${query}`, { signal: controller.signal })
      .then((result) => setResponse({ key, result }))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setResponse({ key, error: err.message });
      });

    return () => controller.abort();
  }, [key, search, category]);

  // Cambia un parámetro de la URL sin perder los demás
  function updateParam(name: 'search' | 'category', value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // sin esto, el formulario recarga toda la página
    const value = new FormData(event.currentTarget).get('search')?.toString().trim() ?? '';
    updateParam('search', value);
  }

  const total = result?.meta.total;

  return (
    <div className="flex flex-col gap-10">
      {/* ---------- Encabezado de la página ---------- */}
      <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="anim-enter">
          {/* text-4xl en celular, sm:text-5xl desde tablet: el título crece con la pantalla */}
          <h1 className="font-display text-4xl sm:text-5xl">Productos</h1>
          {/* min-h: reserva el lugar del texto para que nada "salte" cuando llega el dato */}
          <p className="mt-3 min-h-6 text-muted">
            {total !== undefined && (
              <>
                {total} {total === 1 ? 'producto' : 'productos'}
                {search && <> para “{search}”</>}
              </>
            )}
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 md:w-auto" role="search">
          <label className="relative flex-1 md:w-72 md:flex-none">
            <span className="sr-only">Buscar productos</span>
            {/* Ícono de lupa dibujado en SVG (trazo de 1.75, igual que el resto de los íconos) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              key={search}
              name="search"
              type="search"
              defaultValue={search}
              placeholder="Buscar productos"
              className="h-11 w-full rounded-control border border-line bg-raised pl-9 pr-3 text-sm outline-none transition-colors duration-150 placeholder:text-muted focus:border-accent"
            />
          </label>
          {/* active:scale: el botón "se hunde" al presionarlo (100ms) = el sistema registró el clic */}
          <button className="h-11 rounded-control bg-accent px-5 text-sm font-medium text-on-accent transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.97]">
            Buscar
          </button>
        </form>
      </section>

      {/* ---------- Filtro por categoría ---------- */}
      {categories.length > 0 && (
        // overflow-x-auto: en celular, si no entran, se deslizan de costado en lugar de romper la línea
        <nav aria-label="Categorías" className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ slug: '', name: 'Todo' }, ...categories].map((c) => {
            const active = c.slug === category;
            return (
              <button
                key={c.slug || 'todo'}
                type="button"
                aria-pressed={active}
                onClick={() => updateParam('category', c.slug)}
                className={`h-9 shrink-0 rounded-control border px-4 text-sm font-medium transition-colors duration-150 active:scale-[0.97] ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-raised text-muted hover:border-ink/30 hover:text-ink'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </nav>
      )}

      {/* ---------- Los 4 estados ---------- */}
      {loading && <ProductGridSkeleton />}

      {!loading && error && (
        <div role="alert" className="rounded-card border border-line bg-raised p-8 text-center">
          <p className="font-medium">No pudimos cargar los productos.</p>
          <p className="mt-1 text-sm text-muted">{error}. Revisá que la API esté corriendo y recargá la página.</p>
        </div>
      )}

      {!loading && !error && result?.data.length === 0 && (
        <div className="rounded-card border border-dashed border-line p-14 text-center">
          <p className="font-display text-2xl">Sin resultados</p>
          <p className="mt-2 text-muted">
            {search || category ? 'Probá con otra búsqueda o categoría.' : 'Todavía no hay productos cargados.'}
          </p>
          {(search || category) && (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="mt-5 text-sm font-medium text-accent underline underline-offset-4"
            >
              Ver todos los productos
            </button>
          )}
        </div>
      )}

      {!loading && !error && result && result.data.length > 0 && (
        // key={key}: cuando cambia el filtro, la grilla se vuelve a montar y entra en cascada otra vez.
        // GRILLA RESPONSIVE: 2 columnas en celular, 3 en tablet y 4 en computadora
        <div key={key} className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {result.data.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

// Esqueleto: la forma de la grilla mientras cargan los datos (titila con animate-pulse).
// Tiene las mismas medidas que las tarjetas reales, así nada "salta" cuando llegan.
function ProductGridSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex animate-pulse flex-col gap-4">
          <div className="aspect-[4/5] rounded-card bg-sunken" />
          <div className="space-y-2 px-0.5">
            <div className="h-4 w-3/4 rounded bg-sunken" />
            <div className="h-3 w-1/3 rounded bg-sunken" />
            <div className="h-4 w-1/2 rounded bg-sunken" />
          </div>
        </div>
      ))}
    </div>
  );
}
