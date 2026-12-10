// BUSCADOR DE CIUDAD (combobox): un campo de texto con una lista de sugerencias debajo.
//  - Al enfocar: muestra las localidades de la provincia elegida.
//  - Al escribir: filtra sin importar tildes. Primero las que EMPIEZAN con lo escrito, después las que lo contienen.
//  - Teclado: ↑ ↓ para moverse, Enter para elegir, Esc para cerrar.
//  - Acepta cualquier texto: si la localidad no está en la lista, se usa lo que se escribió.
// Sigue el patrón "combobox" de accesibilidad (role, aria-expanded, aria-activedescendant),
// así los lectores de pantalla anuncian las opciones.
import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { normalize } from '../utils/argentina';

const MAX_VISIBLE = 80; // más que esto no se lee; para el resto, seguir escribiendo

interface Props {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  hint?: ReactNode;
}

export function CityCombobox({ label, name, value, onChange, options, disabled, required, placeholder, hint }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // Coincidencias: primero las que empiezan con el texto, después las que lo contienen
  const matches = useMemo(() => {
    const q = normalize(value);
    if (!q) return options.slice(0, MAX_VISIBLE);
    const starts: string[] = [];
    const contains: string[] = [];
    for (const option of options) {
      const n = normalize(option);
      if (n.startsWith(q)) starts.push(option);
      else if (n.includes(q)) contains.push(option);
    }
    return [...starts, ...contains].slice(0, MAX_VISIBLE);
  }, [value, options]);

  const exact = matches.some((m) => normalize(m) === normalize(value));
  const showList = open && !disabled && options.length > 0 && !(exact && matches.length === 1);

  function choose(option: string) {
    onChange(option);
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, matches.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter' && showList && matches[active]) {
      event.preventDefault(); // con la lista abierta, Enter elige (no envía el formulario)
      choose(matches[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        value={value}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off" // sin el autocompletado del navegador: lo reemplaza esta lista
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && matches[active] ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className="h-11 rounded-control border border-line bg-raised px-3 text-sm outline-none transition-colors duration-150 placeholder:text-muted focus:border-accent disabled:opacity-60"
      />

      {showList && (
        // La lista se abre bajo el campo: aparece con un fundido y baja 4px (150ms), desde arriba
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="anim-dropdown absolute inset-x-0 top-[4.5rem] z-30 max-h-64 overflow-y-auto rounded-control border border-line bg-raised py-1 shadow-lg"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-muted">Sin coincidencias: se va a usar lo que escribiste.</li>
          ) : (
            matches.map((option, i) => (
              <li
                key={option}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // onMouseDown + preventDefault: elige ANTES de que el campo pierda el foco y cierre la lista
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(option);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 text-sm ${i === active ? 'bg-accent-soft text-accent' : ''}`}
              >
                <Highlight text={option} query={value} />
              </li>
            ))
          )}
        </ul>
      )}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

// Resalta en negrita la parte que coincide con lo escrito (sin importar tildes)
function Highlight({ text, query }: { text: string; query: string }) {
  const q = normalize(query);
  const index = q ? normalize(text).indexOf(q) : -1;
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <strong className="font-semibold">{text.slice(index, index + q.length)}</strong>
      {text.slice(index + q.length)}
    </>
  );
}
