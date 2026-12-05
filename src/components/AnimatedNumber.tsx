// NÚMERO ANIMADO, estilo cuentakilómetros: cuando el valor cambia, el número viejo se va y el
// nuevo entra deslizándose. Si sube, se mueven hacia arriba; si baja, hacia abajo.
// Así el cambio se LEE (se ve que pasó de 1 a 2) en lugar de aparecer de golpe.
import { useState } from 'react';

export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const [state, setState] = useState({ current: value, previous: null as number | null, dir: 'up' as 'up' | 'down' });

  // Cuando llega un valor nuevo, se recuerda el anterior para animar la salida.
  // (Actualizar el estado durante el render es válido en React para "recordar el valor anterior".)
  if (value !== state.current) {
    setState({ current: value, previous: state.current, dir: value > state.current ? 'up' : 'down' });
  }

  return (
    // inline-grid + misma celda (col/row-start-1): los dos números se apilan en el mismo lugar.
    // overflow-hidden: lo que sale del recuadro se corta, como en un cuentakilómetros.
    <span className={`relative inline-grid overflow-hidden tabular-nums ${className}`} aria-live="polite">
      {state.previous !== null && (
        <span
          key={`out-${state.previous}-${state.current}`}
          aria-hidden="true"
          className={`col-start-1 row-start-1 text-center anim-num-out-${state.dir}`}
          onAnimationEnd={() => setState((s) => ({ ...s, previous: null }))}
        >
          {state.previous}
        </span>
      )}
      <span
        key={`in-${state.current}`}
        className={`col-start-1 row-start-1 text-center ${state.previous !== null ? `anim-num-in-${state.dir}` : ''}`}
      >
        {state.current}
      </span>
    </span>
  );
}
