// Piezas de interfaz reutilizables: botón y campo de formulario.
// Tenerlas en un solo lugar hace que TODOS los formularios se vean y se comporten igual,
// y que un cambio de estilo se haga una sola vez.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  secondary: 'border border-line bg-raised text-ink hover:border-ink/30',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
  danger: 'border border-line bg-raised text-red-700 hover:border-red-300 hover:bg-red-50',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

export function Button({ variant = 'primary', loading, disabled, className = '', children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      // active:scale: se "hunde" al presionar (feedback). disabled: más tenue y sin efectos.
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
    </svg>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
}

// Campo con su etiqueta: <label> envuelve al <input>, así hacer clic en el texto enfoca el campo.
export function Field({ label, hint, className = '', ...props }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium">{label}</span>
      <input
        {...props}
        className="h-11 rounded-control border border-line bg-raised px-3 text-sm outline-none transition-colors duration-150 placeholder:text-muted focus:border-accent"
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

// Mensaje de error de un formulario. role="alert": los lectores de pantalla lo anuncian al aparecer.
export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="anim-enter rounded-control border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
      {children}
    </p>
  );
}
