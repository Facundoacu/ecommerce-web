// INGRESAR. Si se llegó acá desde una página protegida (el panel), al entrar se vuelve a ella.
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, FormError } from '../components/ui';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      const user = await login(String(form.get('email')), String(form.get('password')));
      navigate(from ?? (user.role === 'ADMIN' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  }

  return (
    <AuthCard title="Ingresar" subtitle="Entrá con tu email y contraseña.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required autoFocus />
        <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required />
        <FormError>{error}</FormError>
        <Button type="submit" loading={sending} className="mt-2 w-full">
          Ingresar
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        ¿No tenés cuenta?{' '}
        <Link to="/registro" className="font-medium text-accent underline underline-offset-4">
          Registrate
        </Link>
      </p>
    </AuthCard>
  );
}

// Tarjeta centrada que comparten Ingresar y Registrarse
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="anim-enter mx-auto w-full max-w-sm py-6 sm:py-12">
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mt-2 text-muted">{subtitle}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
