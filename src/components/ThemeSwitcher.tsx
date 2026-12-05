// Selector de tema: tres botones tipo "segmento". El activo se marca con el color de acento.
// Al hacer clic, el tema nuevo se revela en un círculo desde el botón (ver theme.ts).
import { useState, type MouseEvent } from 'react';
import { getInitialTheme, switchTheme, THEMES, type ThemeId } from '../theme';

export function ThemeSwitcher() {
  const [current, setCurrent] = useState<ThemeId>(getInitialTheme);

  function handleClick(theme: ThemeId, event: MouseEvent<HTMLButtonElement>) {
    if (theme === current) return;
    setCurrent(theme);
    // event.clientX/Y = dónde se hizo clic. Con teclado vale 0, así que se usa el centro del botón.
    const rect = event.currentTarget.getBoundingClientRect();
    const origin =
      event.clientX || event.clientY
        ? { x: event.clientX, y: event.clientY }
        : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    switchTheme(theme, origin);
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-muted">Estilo de la demo</span>
      {/* role="radiogroup": para lectores de pantalla es una elección única entre opciones */}
      <div role="radiogroup" aria-label="Estilo de la tienda" className="flex rounded-control border border-line bg-raised p-1">
        {THEMES.map((theme) => {
          const active = theme.id === current;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={(event) => handleClick(theme.id, event)}
              className={`rounded-control px-3 py-1.5 font-medium transition-colors duration-150 active:scale-[0.97] ${
                active ? 'bg-accent text-on-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {theme.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
