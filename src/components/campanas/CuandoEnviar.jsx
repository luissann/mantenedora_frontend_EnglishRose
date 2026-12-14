import { Input } from '../ui/Input';
import { REPETICION_LABEL, fechaCorta, hoyEnChile } from './comunes';

const OPCIONES = [
  { valor: 'AHORA', nombre: 'Ahora' },
  { valor: 'FECHA', nombre: 'Un día y hora' },
  { valor: 'REPETIR', nombre: 'Que se repita' },
];

const diaSemana = (fecha) => new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${fecha}T00:00:00Z`));

function resumen({ modo, fecha, hora, repeticion, hasta }) {
  if (modo === 'AHORA' || !fecha || !hora) return null;
  if (modo === 'FECHA') return `Saldrá el ${diaSemana(fecha)} ${fechaCorta(fecha)} a las ${hora}.`;
  const cada = repeticion === 'MENSUAL'
    ? `el día ${Number(fecha.slice(8))} de cada mes`
    : `los ${diaSemana(fecha).replace(/o$/, 'os')}, ${REPETICION_LABEL[repeticion]}`;
  return `Saldrá ${cada} a las ${hora}, desde el ${fechaCorta(fecha)}${hasta ? ` hasta el ${fechaCorta(hasta)}` : ' hasta que la detengas'}.`;
}

/** Elige si la campaña sale al tiro, un día puntual o repetida. */
export function CuandoEnviar({ valor, onChange }) {
  const { modo, fecha, hora, repeticion, hasta } = valor;
  const cambiar = (cambios) => onChange({ ...valor, ...cambios });
  const texto = resumen(valor);

  return (
    <div className="space-y-3">
      {OPCIONES.map((o) => (
        <label key={o.valor} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm transition ${modo === o.valor ? 'border-rose bg-rose-light/60' : 'border-border hover:bg-rose-light/30'}`}>
          <input type="radio" name="cuando" checked={modo === o.valor} onChange={() => cambiar({ modo: o.valor })} className="accent-[#C17A5E]" data-testid={`modo-${o.valor.toLowerCase()}`} />
          <span className="font-medium text-text-primary">{o.nombre}</span>
        </label>
      ))}

      {modo !== 'AHORA' && (
        <div className="space-y-3 pt-1">
          <Input type="date" label={modo === 'REPETIR' ? 'Primer envío' : 'Fecha'} value={fecha} min={hoyEnChile()} onChange={(e) => cambiar({ fecha: e.target.value })} data-testid="cuando-fecha" />
          <Input type="time" label="Hora de Chile" value={hora} onChange={(e) => cambiar({ hora: e.target.value })} data-testid="cuando-hora" />
          {modo === 'REPETIR' && (
            <>
              <label className="block text-sm text-text-secondary">
                Se repite
                <select value={repeticion} onChange={(e) => cambiar({ repeticion: e.target.value })} className="mt-1 w-full rounded-2xl border border-border-input bg-white px-4 py-3 text-sm text-text-primary outline-none focus:border-rose" data-testid="cuando-repeticion">
                  {Object.entries(REPETICION_LABEL).map(([v, l]) => <option key={v} value={v}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>)}
                </select>
              </label>
              <Input type="date" label="Hasta (opcional)" value={hasta} min={fecha || hoyEnChile()} onChange={(e) => cambiar({ hasta: e.target.value })} data-testid="cuando-hasta" />
            </>
          )}
          {texto && <p className="rounded-2xl bg-[#FBF7F2] px-4 py-3 text-xs text-text-secondary" data-testid="cuando-resumen">{texto}</p>}
        </div>
      )}
    </div>
  );
}
