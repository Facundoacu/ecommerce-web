// GESTOR DE IMÁGENES de un producto (panel de admin).
// Dos formas de agregar: subir archivos desde la computadora (arrastrar o elegir) o pegar un link.
// Subir un archivo son DOS pasos en la API:
//   1) POST /uploads/images        -> guarda el archivo y devuelve su URL
//   2) POST /products/:id/images   -> asocia esa URL al producto (igual que una imagen por link)
import { useRef, useState, type CSSProperties, type DragEvent, type FormEvent } from 'react';
import { apiFetch } from '../api/client';
import type { ProductImage } from '../types';
import { Button, Field, FormError, Spinner } from './ui';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_MB = 5;

interface Props {
  productId: string;
  productName: string;
  images: ProductImage[];
  onChange: () => void; // se llama después de agregar o borrar, para recargar el producto
}

export function ImageManager({ productId, productName, images, onChange }: Props) {
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string[]>([]); // nombres de archivos subiéndose
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sorted = [...images].sort((a, b) => a.position - b.position);

  // Asocia una URL al producto. La primera imagen (position 0) es la principal del catálogo.
  async function attach(url: string, alt: string, position: number) {
    await apiFetch(`/products/${productId}/images`, {
      method: 'POST',
      body: JSON.stringify({ url, alt: alt || productName, position }),
    });
  }

  async function uploadFiles(files: File[]) {
    setError(null);
    // Se revisa en el navegador ANTES de subir: el usuario no espera para enterarse de que no sirve.
    // (La API vuelve a validar: el navegador se puede saltear, la API no.)
    const invalid = files.find((f) => !ACCEPTED.includes(f.type) || f.size > MAX_MB * 1024 * 1024);
    if (invalid) {
      setError(`“${invalid.name}” no sirve: tiene que ser JPG, PNG, WebP o AVIF de hasta ${MAX_MB} MB.`);
      return;
    }

    setUploading(files.map((f) => f.name));
    try {
      // Uno por uno, en orden, así las posiciones quedan en el orden en que se eligieron
      for (const [i, file] of files.entries()) {
        const form = new FormData();
        form.append('file', file); // "file" = el nombre de campo que espera la API
        const { url } = await apiFetch<{ url: string }>('/uploads/images', { method: 'POST', body: form });
        await attach(url, productName, images.length + i);
      }
      onChange();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading([]);
    }
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    setError(null);
    try {
      await attach(String(form.get('url')).trim(), String(form.get('alt')).trim(), images.length);
      formEl.reset();
      onChange();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  // Borrar pide confirmación con un segundo clic en el mismo botón (sin ventanas emergentes)
  async function handleDelete(imageId: string) {
    if (confirmDelete !== imageId) {
      setConfirmDelete(imageId);
      return;
    }
    setConfirmDelete(null);
    try {
      await apiFetch(`/products/images/${imageId}`, { method: 'DELETE' });
      onChange();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); // sin esto, el navegador abre la imagen en vez de dejarla caer acá
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) void uploadFiles(files);
  }

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-2xl">Imágenes</h2>
        <p className="mt-1 text-sm text-muted">La primera es la que se ve en el catálogo.</p>
      </div>

      {/* ---------- Imágenes actuales ---------- */}
      {sorted.length > 0 ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {sorted.map((image, index) => (
            <li
              key={image.id}
              style={{ '--i': index } as CSSProperties}
              className="anim-item group relative aspect-square overflow-hidden rounded-card border border-line bg-sunken"
            >
              <img src={image.url} alt={image.alt ?? ''} className="h-full w-full object-cover" />
              {index === 0 && (
                <span className="absolute left-2 top-2 rounded-control bg-accent px-2 py-0.5 text-xs font-semibold text-on-accent">
                  Principal
                </span>
              )}
              {/* El botón de borrar aparece al pasar el mouse (y siempre en celulares, donde no hay hover) */}
              <button
                type="button"
                onClick={() => handleDelete(image.id)}
                onBlur={() => setConfirmDelete(null)}
                className={`absolute bottom-2 right-2 rounded-control px-2.5 py-1 text-xs font-medium transition-[opacity,background-color] duration-150 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 ${
                  confirmDelete === image.id ? 'bg-red-600 text-white opacity-100' : 'bg-raised/90 text-ink'
                }`}
              >
                {confirmDelete === image.id ? '¿Borrar?' : 'Quitar'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-muted">
          Este producto todavía no tiene imágenes.
        </p>
      )}

      {/* ---------- Agregar: pestañas Archivo / Link ---------- */}
      <div className="flex flex-col gap-4 rounded-card border border-line bg-raised p-5">
        <div role="tablist" aria-label="Forma de agregar" className="flex gap-1 self-start rounded-control bg-sunken p-1 text-sm">
          {(
            [
              ['file', 'Desde la computadora'],
              ['link', 'Por link'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-control px-3 py-1.5 font-medium transition-colors duration-150 ${
                mode === value ? 'bg-raised text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'file' ? (
          // ZONA DE ARRASTRE: se puede soltar archivos encima o hacer clic para elegirlos.
          // Mientras se arrastra algo encima, el borde y el fondo toman el color del tema.
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`grid min-h-40 cursor-pointer place-items-center rounded-card border-2 border-dashed p-6 text-center transition-colors duration-150 ${
              dragging ? 'border-accent bg-accent-soft' : 'border-line hover:border-ink/30'
            }`}
          >
            {uploading.length > 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted">
                <Spinner /> Subiendo {uploading.length === 1 ? uploading[0] : `${uploading.length} imágenes`}…
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7 text-muted" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 16V4m0 0-4 4m4-4 4 4" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
                <p className="text-sm font-medium">{dragging ? 'Soltá para subir' : 'Arrastrá imágenes o hacé clic para elegir'}</p>
                <p className="text-xs text-muted">JPG, PNG, WebP o AVIF · hasta {MAX_MB} MB cada una</p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED.join(',')}
              multiple
              hidden
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = ''; // permite volver a elegir el mismo archivo
                if (files.length) void uploadFiles(files);
              }}
            />
          </div>
        ) : (
          <form onSubmit={handleLink} className="flex flex-col gap-3">
            <Field
              label="Dirección de la imagen"
              name="url"
              type="url"
              required
              placeholder="https://images.unsplash.com/…"
              hint="Clic derecho sobre la foto → “Copiar dirección de imagen”."
            />
            <Field label="Descripción (opcional)" name="alt" placeholder={productName} />
            <Button type="submit" className="self-start">
              Agregar imagen
            </Button>
          </form>
        )}

        <FormError>{error}</FormError>
      </div>
    </section>
  );
}
