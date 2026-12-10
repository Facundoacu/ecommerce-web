// Campos de la dirección de envío. Provincia (lista) -> Ciudad (buscador con las localidades
// de esa provincia). La ciudad acepta cualquier texto, por si la localidad no figura en la lista.
import { useEffect, useState } from 'react';
import { fetchCities, PROVINCES } from '../utils/argentina';
import { CityCombobox } from './CityCombobox';
import { Field } from './ui';

type CitiesState = { provinceId: string; status: 'loading' | 'ready' | 'error'; cities: string[] };

export function AddressFields() {
  const [provinceId, setProvinceId] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState<CitiesState | null>(null);

  useEffect(() => {
    if (!provinceId) return;
    let cancelled = false;
    fetchCities(provinceId)
      .then((cities) => !cancelled && setState({ provinceId, status: 'ready', cities }))
      .catch(() => !cancelled && setState({ provinceId, status: 'error', cities: [] }));
    return () => {
      cancelled = true;
    };
  }, [provinceId]);

  // "Cargando" se calcula: si lo guardado no es de la provincia elegida, todavía no llegó
  const current = state?.provinceId === provinceId ? state : null;
  const status = !provinceId ? 'idle' : (current?.status ?? 'loading');
  const cities = current?.cities ?? [];
  const provinceName = PROVINCES.find((p) => p.id === provinceId)?.name ?? '';

  const cityHint = {
    idle: 'Elegí primero la provincia.',
    loading: 'Cargando localidades…',
    ready: `${cities.length.toLocaleString('es-AR')} localidades. Si la tuya no está, escribila igual.`,
    error: 'No pudimos cargar la lista: escribí tu ciudad.',
  }[status];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Provincia</span>
          <select
            required
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value);
              setCity(''); // otra provincia: la ciudad anterior ya no corresponde
            }}
            className="h-11 rounded-control border border-line bg-raised px-3 text-sm outline-none transition-colors duration-150 focus:border-accent"
          >
            <option value="" disabled>
              Elegí una provincia
            </option>
            {PROVINCES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {/* El formulario manda el NOMBRE de la provincia (el select guarda el id de Georef) */}
          <input type="hidden" name="province" value={provinceName} />
        </label>

        <CityCombobox
          label="Ciudad / localidad"
          name="city"
          required
          disabled={!provinceId}
          value={city}
          onChange={setCity}
          options={cities}
          placeholder={provinceId ? 'Escribí o elegí de la lista' : ''}
          hint={cityHint}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field label="Calle" name="street" autoComplete="address-line1" required minLength={2} />
        <Field label="Número" name="number" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Piso / depto. (opcional)" name="apartment" autoComplete="address-line2" />
        <Field label="Código postal" name="postalCode" autoComplete="postal-code" required pattern="[A-Za-z0-9]{4,8}" hint="Ej: 7000 o B7000ABC" />
      </div>
    </>
  );
}
