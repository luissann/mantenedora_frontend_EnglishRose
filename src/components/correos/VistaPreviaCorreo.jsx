import { useEffect, useState } from 'react';
import { Monitor, Smartphone, X } from 'lucide-react';
import { previsualizarCorreo } from '../../api/correos';
import { Spinner } from '../ui/Spinner';

/** Muestra el correo tal como lo recibe un estudiante (el HTML final lo arma el servidor, igual que al enviar). */
export function VistaPreviaCorreo({ isOpen, onClose, asunto, cuerpoHtml, estilo = 'MARCA' }) {
  const [vista, setVista] = useState(null);
  const [error, setError] = useState('');
  const [movil, setMovil] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelado = false;
    setVista(null);
    setError('');
    previsualizarCorreo({ asunto, cuerpo_html: cuerpoHtml, estilo })
      .then((r) => { if (!cancelado) setVista(r.data); })
      .catch((e) => { if (!cancelado) setError(e.response?.data?.message || 'No se pudo generar la vista previa'); });
    return () => { cancelado = true; };
  }, [isOpen, asunto, cuerpoHtml, estilo]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6" role="dialog" aria-modal="true" aria-label="Vista previa del correo">
      <div className="flex max-h-full w-full max-w-4xl flex-col rounded-3xl bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.14em] text-text-secondary">Así lo verá el estudiante</p>
            <p className="truncate text-base font-semibold text-text-primary" data-testid="vista-previa-asunto">{vista?.asunto || asunto || '(sin asunto)'}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-2xl border border-border-input bg-white p-1">
              <button type="button" onClick={() => setMovil(false)} className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm ${!movil ? 'bg-rose-light text-rose' : 'text-text-secondary'}`}><Monitor className="h-4 w-4" /> Computador</button>
              <button type="button" onClick={() => setMovil(true)} className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm ${movil ? 'bg-rose-light text-rose' : 'text-text-secondary'}`}><Smartphone className="h-4 w-4" /> Celular</button>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar vista previa" className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-rose-light"><X className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-[#F5EEE6] p-4">
          {error ? (
            <p className="py-16 text-center text-sm text-red-600">{error}</p>
          ) : !vista ? (
            <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>
          ) : (
            <iframe
              title="Vista previa del correo"
              srcDoc={vista.html}
              sandbox=""
              className="mx-auto block h-[65vh] rounded-xl border border-border bg-white transition-all"
              style={{ width: movil ? 375 : '100%', maxWidth: '100%' }}
            />
          )}
        </div>
        <p className="border-t border-border px-6 py-3 text-xs text-text-secondary">El nombre es un ejemplo (“María”): en cada correo va el nombre de cada estudiante.</p>
      </div>
    </div>
  );
}

export default VistaPreviaCorreo;
