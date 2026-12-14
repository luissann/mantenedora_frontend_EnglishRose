import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { previsualizarCampana } from '../../api/campanas';
import { Spinner } from '../ui/Spinner';

/** Pinta *negrita*, _cursiva_ y ~tachado~ como lo hace WhatsApp. */
function TextoWhatsapp({ texto }) {
  const partes = String(texto || '').split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g);
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#111b21]">
      {partes.map((p, i) => {
        if (/^\*[^*\n]+\*$/.test(p)) return <strong key={i}>{p.slice(1, -1)}</strong>;
        if (/^_[^_\n]+_$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
        if (/^~[^~\n]+~$/.test(p)) return <s key={i}>{p.slice(1, -1)}</s>;
        return p;
      })}
    </p>
  );
}

/** Muestra cómo llegará la campaña por cada canal marcado (el contenido lo arma el servidor, igual que al enviar). */
export function VistaPreviaCampana({ isOpen, onClose, datos }) {
  const [vista, setVista] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelado = false;
    setVista(null);
    setError('');
    previsualizarCampana(datos)
      .then((r) => { if (!cancelado) setVista(r.data); })
      .catch((e) => { if (!cancelado) setError(e.response?.data?.message || 'No se pudo generar la vista previa'); });
    return () => { cancelado = true; };
    // Se pide al abrir; mientras está abierta el borrador no cambia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const ambos = datos.canal_whatsapp && datos.canal_correo;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6" role="dialog" aria-modal="true" aria-label="Vista previa de la campaña">
      <div className="flex max-h-full w-full max-w-5xl flex-col rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <p className="text-base font-semibold text-text-primary">Así le llegará al estudiante</p>
          <button type="button" onClick={onClose} aria-label="Cerrar vista previa" className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-rose-light"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-auto p-4">
          {error ? (
            <p className="py-16 text-center text-sm text-red-600">{error}</p>
          ) : !vista ? (
            <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>
          ) : (
            <div className={`grid gap-4 ${ambos ? 'lg:grid-cols-[22rem_minmax(0,1fr)]' : ''}`}>
              {datos.canal_whatsapp && (
                <section aria-label="WhatsApp">
                  <p className="mb-2 text-xs uppercase tracking-[0.14em] text-text-secondary">WhatsApp</p>
                  <div className="rounded-2xl bg-[#efeae2] p-4">
                    <div className="ml-auto max-w-[20rem] rounded-xl rounded-tr-sm bg-[#d9fdd3] p-2 shadow-sm" data-testid="vista-whatsapp">
                      {vista.whatsapp.imagen && <img src={vista.whatsapp.imagen} alt="Imagen de la campaña" className="mb-2 w-full rounded-lg" />}
                      <TextoWhatsapp texto={vista.whatsapp.texto} />
                    </div>
                  </div>
                </section>
              )}
              {datos.canal_correo && (
                <section aria-label="Correo" className="min-w-0">
                  <p className="mb-2 text-xs uppercase tracking-[0.14em] text-text-secondary">Correo · {vista.correo.asunto}</p>
                  <iframe title="Vista previa del correo" srcDoc={vista.correo.html} sandbox="" className="block h-[62vh] w-full rounded-2xl border border-border bg-white" />
                </section>
              )}
            </div>
          )}
        </div>
        <p className="border-t border-border px-6 py-3 text-xs text-text-secondary">El nombre es un ejemplo (“María”): a cada estudiante le llega el suyo.</p>
      </div>
    </div>
  );
}

export default VistaPreviaCampana;
