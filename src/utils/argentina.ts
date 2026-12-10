// Provincias y localidades de Argentina para el formulario de envío.
//
// Las localidades están guardadas en el propio proyecto (public/data/localidades-ar.json, 62 KB):
// así el formulario no depende de ningún servicio externo. Fuente: INDEC, vía Georef (datos.gob.ar),
// licencia CC BY 4.0. El archivo se descarga una sola vez, recién cuando se elige una provincia.

export const PROVINCES = [
  { id: '06', name: 'Buenos Aires' },
  { id: '02', name: 'Ciudad Autónoma de Buenos Aires' },
  { id: '10', name: 'Catamarca' },
  { id: '22', name: 'Chaco' },
  { id: '26', name: 'Chubut' },
  { id: '14', name: 'Córdoba' },
  { id: '18', name: 'Corrientes' },
  { id: '30', name: 'Entre Ríos' },
  { id: '34', name: 'Formosa' },
  { id: '38', name: 'Jujuy' },
  { id: '42', name: 'La Pampa' },
  { id: '46', name: 'La Rioja' },
  { id: '50', name: 'Mendoza' },
  { id: '54', name: 'Misiones' },
  { id: '58', name: 'Neuquén' },
  { id: '62', name: 'Río Negro' },
  { id: '66', name: 'Salta' },
  { id: '70', name: 'San Juan' },
  { id: '74', name: 'San Luis' },
  { id: '78', name: 'Santa Cruz' },
  { id: '82', name: 'Santa Fe' },
  { id: '86', name: 'Santiago del Estero' },
  { id: '94', name: 'Tierra del Fuego' },
  { id: '90', name: 'Tucumán' },
] as const;

type CitiesFile = Record<string, string[]>;
let filePromise: Promise<CitiesFile> | null = null; // se pide una sola vez y se comparte

export async function fetchCities(provinceId: string): Promise<string[]> {
  filePromise ??= fetch('/data/localidades-ar.json').then((r) => {
    if (!r.ok) throw new Error('No se pudo cargar el listado de localidades');
    return r.json() as Promise<CitiesFile>;
  });
  try {
    return (await filePromise)[provinceId] ?? [];
  } catch (error) {
    filePromise = null; // si falló, el próximo intento vuelve a pedirlo
    throw error;
  }
}

// Para buscar sin importar tildes ni mayúsculas: "Rio Cuarto" encuentra "Río Cuarto"
export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
