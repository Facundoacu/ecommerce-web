import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="anim-enter py-24 text-center">
      <p className="font-display text-7xl text-accent">404</p>
      <h1 className="font-display mt-4 text-2xl">Esta página no existe</h1>
      <Link to="/" className="mt-6 inline-block text-sm font-medium text-accent underline underline-offset-4">
        Volver al catálogo
      </Link>
    </div>
  );
}
