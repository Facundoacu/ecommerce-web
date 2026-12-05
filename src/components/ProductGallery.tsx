// GALERÍA DEL PRODUCTO
//  - Foto grande + miniaturas: tocar una miniatura cambia la foto (fundido corto), sin abrir nada.
//  - Cursor sobre la foto (con mouse): después de un instante, zoom que sigue al cursor, como una lupa.
//  - Clic en la foto: se abre el VISOR a pantalla completa. La misma foto "viaja" desde su lugar
//    hasta el centro (View Transitions API) y abajo quedan las miniaturas para cambiarla.
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import type { ProductImage } from '../types';

const ZOOM_DELAY_MS = 300; // espera antes de activar la lupa
const ZOOM_SCALE = 1.8;

interface Props {
  images: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: Props) {
  const sorted = [...images].sort((a, b) => a.position - b.position);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const zoomImgRef = useRef<HTMLImageElement>(null);
  const zoomTimer = useRef<number | undefined>(undefined);

  const current = sorted[index];
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canTransition = () => Boolean(document.startViewTransition) && !reduceMotion();

  // Abrir/cerrar el <dialog> nativo. useLayoutEffect (y no useEffect) porque tiene que pasar
  // en el mismo instante en que React actualiza la página: la View Transition "fotografía" ese momento.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      triggerRef.current?.focus({ preventScroll: true }); // el foco vuelve a la foto
    }
  }, [open]);

  // Cambia el estado del visor dentro de una View Transition (si se puede).
  // flushSync obliga a React a actualizar la página YA, dentro del "antes y después" que anima el navegador.
  function setOpenAnimated(next: boolean) {
    if (!canTransition()) {
      setOpen(next);
      return;
    }
    document.startViewTransition(() => flushSync(() => setOpen(next)));
  }

  // Teclado dentro del visor: flechas para cambiar de foto (Esc lo maneja el <dialog>)
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') setIndex((i) => (i + 1) % sorted.length);
      if (event.key === 'ArrowLeft') setIndex((i) => (i - 1 + sorted.length) % sorted.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, sorted.length]);

  // ---------- Lupa: zoom que sigue al cursor ----------
  // Se manipula el estilo directo (sin estado de React): mover el mouse dispara decenas de eventos
  // por segundo y redibujar el componente en cada uno sería un desperdicio.
  function zoomStart() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    window.clearTimeout(zoomTimer.current);
    zoomTimer.current = window.setTimeout(() => {
      const img = zoomImgRef.current;
      if (img) img.style.transform = `scale(${ZOOM_SCALE})`;
    }, ZOOM_DELAY_MS);
  }
  function zoomMove(event: MouseEvent<HTMLElement>) {
    const img = zoomImgRef.current;
    if (!img) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    img.style.transformOrigin = `${x}% ${y}%`; // el zoom se centra donde está el cursor
  }
  function zoomEnd() {
    window.clearTimeout(zoomTimer.current);
    const img = zoomImgRef.current;
    if (img) img.style.transform = '';
  }

  if (!current) {
    return (
      <div className="grid aspect-[4/5] place-items-center rounded-card bg-sunken">
        <span aria-hidden="true" className="font-display text-9xl text-muted/25">
          {productName[0]}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* ---------- Foto principal ---------- */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          zoomEnd();
          setOpenAnimated(true);
        }}
        onMouseEnter={zoomStart}
        onMouseMove={zoomMove}
        onMouseLeave={zoomEnd}
        aria-label={`Ampliar foto ${index + 1} de ${sorted.length}`}
        className="relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-card bg-sunken"
      >
        <img
          // key: al cambiar de foto se monta una <img> nueva y entra con el fundido (anim-photo)
          key={current.id}
          ref={zoomImgRef}
          src={current.url}
          alt={current.alt ?? productName}
          // viewTransitionName: SOLO mientras el visor está cerrado. Al abrir, el nombre pasa a la foto
          // del visor; el navegador ve "la misma foto" en dos lugares y anima el viaje entre ambos.
          style={{ viewTransitionName: open ? 'none' : 'product-photo' }}
          className="anim-photo h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)]"
        />
      </button>

      {/* ---------- Miniaturas (cambian la foto sin abrir el visor) ---------- */}
      {sorted.length > 1 && <Thumbnails images={sorted} index={index} onSelect={setIndex} />}

      {/* ---------- Visor ampliado ---------- */}
      <dialog
        ref={dialogRef}
        aria-label={`Fotos de ${productName}`}
        className={`lightbox ${canTransition() ? '' : 'lightbox-fallback'}`}
        // Esc: el navegador cerraría el dialog de golpe; se intercepta para cerrarlo con animación
        onCancel={(event) => {
          event.preventDefault();
          setOpenAnimated(false);
        }}
        // Clic en el fondo (fuera de la foto y de los controles) = cerrar
        onClick={(event) => event.target === event.currentTarget && setOpenAnimated(false)}
      >
        {open && (
          <div
            className="flex h-full flex-col items-center justify-center gap-5 p-4 sm:p-8"
            onClick={(event) => event.target === event.currentTarget && setOpenAnimated(false)}
          >
            <button
              type="button"
              onClick={() => setOpenAnimated(false)}
              aria-label="Cerrar"
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
            >
              <Icon d="M6 6l12 12M18 6 6 18" />
            </button>

            <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
              {sorted.length > 1 && (
                <ArrowButton side="left" onClick={() => setIndex((i) => (i - 1 + sorted.length) % sorted.length)} />
              )}
              <img
                key={current.id}
                src={current.url}
                alt={current.alt ?? productName}
                style={{ viewTransitionName: 'product-photo' }}
                className="anim-photo max-h-full max-w-full rounded-card object-contain"
              />
              {sorted.length > 1 && (
                <ArrowButton side="right" onClick={() => setIndex((i) => (i + 1) % sorted.length)} />
              )}
            </div>

            {sorted.length > 1 && (
              <div className="flex flex-col items-center gap-3">
                <Thumbnails images={sorted} index={index} onSelect={setIndex} dark />
                <p className="text-sm text-white/60 tabular-nums">
                  {index + 1} / {sorted.length}
                </p>
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}

// Fila de miniaturas. La seleccionada lleva un borde del color del tema (o blanco en el visor).
function Thumbnails({
  images,
  index,
  onSelect,
  dark = false,
}: {
  images: ProductImage[];
  index: number;
  onSelect: (i: number) => void;
  dark?: boolean;
}) {
  return (
    <div role="group" aria-label="Elegir foto" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
      {images.map((image, i) => {
        const active = i === index;
        return (
          <button
            key={image.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-label={`Ver foto ${i + 1}`}
            aria-current={active || undefined}
            className={`h-16 w-16 shrink-0 overflow-hidden rounded-control border-2 transition-[border-color,opacity,transform] duration-150 active:scale-[0.96] ${
              active
                ? dark
                  ? 'border-white'
                  : 'border-accent'
                : `border-transparent ${dark ? 'opacity-50 hover:opacity-100' : 'opacity-70 hover:opacity-100'}`
            }`}
          >
            <img src={image.url} alt="" className="h-full w-full object-cover" />
          </button>
        );
      })}
    </div>
  );
}

function ArrowButton({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Foto anterior' : 'Foto siguiente'}
      className={`absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 sm:grid ${
        side === 'left' ? 'left-0' : 'right-0'
      }`}
    >
      <Icon d={side === 'left' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
    </button>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
