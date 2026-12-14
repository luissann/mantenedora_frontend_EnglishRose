import { useMemo, useState } from 'react';
import { Search, MessageCircle, Mail } from 'lucide-react';
import { useEstudiantesCampana } from '../../hooks/useCampanas';
import { Spinner } from '../ui/Spinner';

const OPCIONES = [
  { value: 'ACTIVOS', label: 'Estudiantes activos' },
  { value: 'TODOS', label: 'Todos los estudiantes' },
  { value: 'SELECCION', label: 'Elegir a mano' },
];

const personas = (n) => `${n} estudiante${n === 1 ? '' : 's'}`;

/** Elige a quién va la campaña y muestra cuántos la recibirán por cada canal marcado. */
export function SelectorEstudiantesCampana({ destinatarios, onChangeDestinatarios, ids, onChangeIds, canales, conteo }) {
  const [busqueda, setBusqueda] = useState('');
  const { data, isLoading } = useEstudiantesCampana(destinatarios === 'SELECCION');
  const estudiantes = data?.data || [];
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return q ? estudiantes.filter((e) => e.nombre.toLowerCase().includes(q)) : estudiantes;
  }, [estudiantes, busqueda]);

  const puede = (e) => (canales.whatsapp && e.puedeWhatsapp) || (canales.correo && e.puedeCorreo);
  const alternar = (id) => onChangeIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const marcarVisibles = () => onChangeIds([...new Set([...ids, ...filtrados.filter(puede).map((e) => e.id)])]);

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Destinatarios" className="space-y-2">
        {OPCIONES.map((o) => (
          <label key={o.value} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${destinatarios === o.value ? 'border-rose bg-rose-light/60' : 'border-border hover:bg-rose-light/30'}`}>
            <input type="radio" name="destinatarios" value={o.value} checked={destinatarios === o.value} onChange={() => onChangeDestinatarios(o.value)} className="accent-[#C17A5E]" />
            <span className="text-sm font-semibold text-text-primary">{o.label}</span>
          </label>
        ))}
      </div>

      {destinatarios === 'SELECCION' && (
        <div className="rounded-2xl border border-border">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-4 w-4 text-text-secondary" />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar estudiante" className="w-full bg-transparent text-sm outline-none" />
          </div>
          <div className="flex items-center justify-between px-3 py-2 text-xs text-text-secondary">
            <span>{ids.length} marcado(s)</span>
            <span className="flex gap-3">
              <button type="button" onClick={marcarVisibles} className="font-semibold text-rose hover:underline">Marcar los que se ven</button>
              <button type="button" onClick={() => onChangeIds([])} className="hover:underline">Quitar todos</button>
            </span>
          </div>
          <ul className="max-h-64 divide-y divide-border overflow-y-auto" data-testid="lista-estudiantes">
            {isLoading && <li className="flex justify-center py-6"><Spinner size="md" /></li>}
            {!isLoading && filtrados.length === 0 && <li className="px-3 py-6 text-center text-sm text-text-secondary">Sin resultados</li>}
            {filtrados.map((e) => (
              <li key={e.id}>
                <label className={`flex items-center gap-3 px-3 py-2 text-sm ${puede(e) ? 'cursor-pointer hover:bg-rose-light/30' : 'opacity-60'}`}>
                  <input type="checkbox" checked={ids.includes(e.id)} disabled={!puede(e)} onChange={() => alternar(e.id)} className="accent-[#C17A5E]" />
                  <span className="min-w-0 flex-1 truncate text-text-primary">{e.nombre}{!e.activo && <span className="ml-2 text-xs text-text-secondary">(inactivo)</span>}</span>
                  <span className="flex shrink-0 gap-1.5">
                    <MessageCircle className={`h-4 w-4 ${e.puedeWhatsapp ? 'text-green-600' : 'text-slate-300'}`} aria-label={e.puedeWhatsapp ? 'Tiene WhatsApp' : 'Sin teléfono'} />
                    <Mail className={`h-4 w-4 ${e.puedeCorreo ? 'text-rose' : 'text-slate-300'}`} aria-label={e.puedeCorreo ? 'Recibe correo' : 'No recibe correo'} />
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl bg-[#FBF7F2] px-4 py-3 text-sm" aria-live="polite" data-testid="resumen-destinatarios">
        {destinatarios === 'SELECCION' && ids.length === 0 ? (
          <span className="text-text-secondary">Marca al menos un estudiante.</span>
        ) : !canales.whatsapp && !canales.correo ? (
          <span className="text-text-secondary">Marca WhatsApp o correo.</span>
        ) : !conteo ? (
          <span className="text-text-secondary">Calculando…</span>
        ) : (
          <div className="space-y-1">
            {canales.whatsapp && (
              <p className="text-text-primary">WhatsApp: <strong data-testid="total-whatsapp">{personas(conteo.whatsapp)}</strong>
                {conteo.sinTelefono > 0 && <span className="text-text-secondary"> · {conteo.sinTelefono} sin teléfono</span>}
              </p>
            )}
            {canales.correo && (
              <p className="text-text-primary">Correo: <strong data-testid="total-correo">{personas(conteo.correo)}</strong>
                {conteo.sinCorreo > 0 && <span className="text-text-secondary"> · {conteo.sinCorreo} sin correo</span>}
                {conteo.bajas > 0 && <span className="text-text-secondary"> · {conteo.bajas} pidieron no recibir</span>}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SelectorEstudiantesCampana;
