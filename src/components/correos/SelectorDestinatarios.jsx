import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useEstudiantesCorreo, useContarDestinatarios } from '../../hooks/useCorreos';
import { Spinner } from '../ui/Spinner';

const OPCIONES = [
  { value: 'ACTIVOS', label: 'Estudiantes activos', ayuda: 'Los que hoy están en la academia.' },
  { value: 'TODOS', label: 'Todos los estudiantes', ayuda: 'Incluye a quienes están inactivos.' },
  { value: 'SELECCION', label: 'Elegir a mano', ayuda: 'Marca uno por uno a quién enviarlo.' },
];

/** Elige a quién va el correo y muestra cuántos lo recibirán (y por qué otros se omiten). */
export function SelectorDestinatarios({ destinatarios, onChangeDestinatarios, ids, onChangeIds, disabled = false }) {
  const [busqueda, setBusqueda] = useState('');
  const { data: estudiantesResp, isLoading } = useEstudiantesCorreo(destinatarios === 'SELECCION');
  const conteo = useContarDestinatarios(destinatarios, ids, destinatarios !== 'SELECCION' || ids.length > 0);
  const c = conteo.data?.data;

  const estudiantes = estudiantesResp?.data || [];
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return q ? estudiantes.filter((e) => e.nombre.toLowerCase().includes(q) || (e.email || '').toLowerCase().includes(q)) : estudiantes;
  }, [estudiantes, busqueda]);

  const alternar = (id) => onChangeIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const marcarVisibles = () => onChangeIds([...new Set([...ids, ...filtrados.filter((e) => e.estado === 'PENDIENTE').map((e) => e.id)])]);

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Destinatarios" className="space-y-2">
        {OPCIONES.map((o) => (
          <label key={o.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${destinatarios === o.value ? 'border-rose bg-rose-light/60' : 'border-border hover:bg-rose-light/30'} ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
            <input type="radio" name="destinatarios" value={o.value} checked={destinatarios === o.value} onChange={() => onChangeDestinatarios(o.value)} className="mt-1 accent-[#C17A5E]" />
            <span>
              <span className="block text-sm font-semibold text-text-primary">{o.label}</span>
              <span className="block text-xs text-text-secondary">{o.ayuda}</span>
            </span>
          </label>
        ))}
      </div>

      {destinatarios === 'SELECCION' && (
        <div className="rounded-2xl border border-border">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-4 w-4 text-text-secondary" />
            <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre o correo" aria-label="Buscar estudiante" className="w-full bg-transparent text-sm outline-none" />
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
            {filtrados.map((e) => {
              const puede = e.estado === 'PENDIENTE';
              return (
                <li key={e.id}>
                  <label className={`flex items-center gap-3 px-3 py-2 text-sm ${puede ? 'cursor-pointer hover:bg-rose-light/30' : 'opacity-60'}`}>
                    <input type="checkbox" checked={ids.includes(e.id)} disabled={!puede} onChange={() => alternar(e.id)} className="accent-[#C17A5E]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-text-primary">{e.nombre}{!e.activo && <span className="ml-2 text-xs text-text-secondary">(inactivo)</span>}</span>
                      <span className="block truncate text-xs text-text-secondary">{puede ? e.email : e.motivo}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="rounded-2xl bg-[#FBF7F2] px-4 py-3 text-sm" aria-live="polite" data-testid="resumen-destinatarios">
        {destinatarios === 'SELECCION' && ids.length === 0 ? (
          <span className="text-text-secondary">Marca al menos un estudiante.</span>
        ) : !c ? (
          <span className="text-text-secondary">Calculando…</span>
        ) : (
          <>
            <p className="text-text-primary"><strong data-testid="total-recibiran">{c.recibiran}</strong> {c.recibiran === 1 ? 'estudiante recibirá' : 'estudiantes recibirán'} este correo.</p>
            {(c.sinCorreo > 0 || c.bajas > 0) && (
              <p className="mt-1 text-xs text-text-secondary">
                Se omiten {c.sinCorreo > 0 && `${c.sinCorreo} sin correo registrado`}{c.sinCorreo > 0 && c.bajas > 0 && ' y '}{c.bajas > 0 && `${c.bajas} que pidieron no recibir correos`}.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default SelectorDestinatarios;
