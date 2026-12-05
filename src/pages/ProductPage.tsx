// Detalle del producto: lo armamos en el próximo paso. Por ahora muestra qué producto se eligió.
import { Link, useParams } from 'react-router-dom';

export function ProductPage() {
  const { slug } = useParams(); // lee el :slug de la URL (/producto/mate-imperial -> "mate-imperial")
  return (
    <div className="anim-enter py-24 text-center text-muted">
      <p>
        Detalle de <strong className="text-ink">{slug}</strong>: próximamente.
      </p>
      <Link to="/" className="mt-6 inline-block text-sm font-medium text-accent underline underline-offset-4">
        Volver al catálogo
      </Link>
    </div>
  );
}
