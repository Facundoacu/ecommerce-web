// REGISTRARSE. Crea una cuenta de cliente y entra directamente.
// Las reglas (contraseña con mayúscula, minúscula y número, etc.) las valida la API: acá se
// muestran como ayuda, y si algo no cumple, se muestra el mensaje que devuelve la API.
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, FormError } from '../components/ui';
import { AuthCard } from './LoginPage';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      await register({
        firstName: String(form.get('firstName')),
        lastName: String(form.get('lastName')),
        email: String(form.get('email')),
        password: String(form.get('password')),
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSending(false);
    }
  }

  return (
    <AuthCard title="Crear cuenta" subtitle="Registrate para comprar y seguir tus pedidos.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nombre" name="firstName" autoComplete="given-name" required minLength={2} />
          <Field label="Apellido" name="lastName" autoComplete="family-name" required minLength={2} />
        </div>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="Mínimo 8 caracteres, con una mayúscula, una minúscula y un número."
        />
        <FormError>{error}</FormError>
        <Button type="submit" loading={sending} className="mt-2 w-full">
          Crear cuenta
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        ¿Ya tenés cuenta?{' '}
        <Link to="/ingresar" className="font-medium text-accent underline underline-offset-4">
          Ingresá
        </Link>
      </p>
    </AuthCard>
  );
}
