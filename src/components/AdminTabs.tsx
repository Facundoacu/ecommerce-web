// Pestañas del panel de admin: Productos / Órdenes.
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/admin', label: 'Productos', end: true },
  { to: '/admin/ordenes', label: 'Órdenes', end: false },
];

export function AdminTabs() {
  return (
    <nav aria-label="Secciones del panel" className="flex gap-1 border-b border-line">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          // La pestaña activa se marca con una línea del color del tema debajo
          className={({ isActive }) =>
            `-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors duration-150 ${
              isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
