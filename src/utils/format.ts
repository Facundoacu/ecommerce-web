// Formatea un precio como en Argentina: 25000 -> "$ 25.000" y 25000.5 -> "$ 25.000,50"
// Intl.NumberFormat viene incluido en el navegador: no hace falta ninguna librería.
export function formatPrice(value: string | number, currency = 'ARS') {
  const amount = Number(value);
  const hasCents = !Number.isInteger(amount);
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    // sin centavos cuando el precio es redondo: "$ 25.000" en vez de "$ 25.000,00"
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
