// Temas de la tienda: cambiar de tema = cambiar el atributo data-theme del <html>.
// Los colores, tipografías y redondeos los pone el CSS (index.css) según ese atributo.

export const THEMES = [
  { id: 'neutro', label: 'Neutro' },
  { id: 'yerba', label: 'Yerba' },
  { id: 'energia', label: 'Energía' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const STORAGE_KEY = 'tienda-theme';
const isTheme = (value: unknown): value is ThemeId => THEMES.some((t) => t.id === value);

// Tema inicial: el que el visitante eligió antes, si no el del .env (VITE_THEME), si no "neutro".
export function getInitialTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // localStorage puede no estar disponible (modo privado, iframes): se ignora.
  }
  const fromEnv = import.meta.env.VITE_THEME;
  return isTheme(fromEnv) ? fromEnv : 'neutro';
}

function applyTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // sin persistencia: el tema dura hasta recargar
  }
}

// Cambia el tema con una transición: la página nueva se revela en un círculo que nace donde
// se hizo clic. Usa la View Transitions API del navegador: toma una "foto" de la página vieja,
// aplica el cambio y anima entre las dos. Si el navegador no la soporta o el usuario pidió
// menos movimiento, el cambio es instantáneo.
export function switchTheme(theme: ThemeId, origin?: { x: number; y: number }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduceMotion || !origin) {
    applyTheme(theme);
    return;
  }

  // La clase apaga el fundido por defecto SOLO durante esta transición (ver index.css)
  const root = document.documentElement;
  root.classList.add('theme-transition');
  const transition = document.startViewTransition(() => applyTheme(theme));
  transition.finished.finally(() => root.classList.remove('theme-transition'));
  transition.ready.then(() => {
    // radio necesario para cubrir toda la pantalla desde el punto de clic
    const radius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y),
    );
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      { duration: 550, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  });
}

// Aplica el tema inicial ANTES de que React dibuje, para que no "parpadee" el tema por defecto.
document.documentElement.dataset.theme = getInitialTheme();
