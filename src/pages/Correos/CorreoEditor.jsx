import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, Save, Send, FlaskConical, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/shared/PageHeader';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { EditorCorreo } from '../../components/correos/EditorCorreo';
import { SelectorDestinatarios } from '../../components/correos/SelectorDestinatarios';
import { VistaPreviaCorreo } from '../../components/correos/VistaPreviaCorreo';
import {
  useEstadoCorreos, useContarDestinatarios, useCrearCorreo, useActualizarCorreo, useEnviarPrueba, useEnviarCorreo,
} from '../../hooks/useCorreos';
import useAuthStore from '../../store/authStore';

/** Redacta un correo nuevo o retoma un borrador. `correo` es el borrador cargado (o undefined si es nuevo). */
export default function CorreoEditor({ correo }) {
  const navigate = useNavigate();
  const usuario = useAuthStore((s) => s.user ?? s.usuario);
  const [id, setId] = useState(correo?.id ?? null);
  const [asunto, setAsunto] = useState(correo?.asunto ?? '');
  const [cuerpo, setCuerpo] = useState(correo?.cuerpo_html ?? '');
  const [destinatarios, setDestinatarios] = useState(correo?.destinatarios ?? 'ACTIVOS');
  const [estilo, setEstilo] = useState(correo?.estilo ?? 'MARCA');
  const [ids, setIds] = useState([]);
  const [sucio, setSucio] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [emailPrueba, setEmailPrueba] = useState(usuario?.email || '');

  const { data: estadoResp } = useEstadoCorreos();
  const servidor = estadoResp?.data;
  const crear = useCrearCorreo();
  const actualizar = useActualizarCorreo();
  const prueba = useEnviarPrueba();
  const enviar = useEnviarCorreo();
  const conteo = useContarDestinatarios(destinatarios, ids, destinatarios !== 'SELECCION' || ids.length > 0).data?.data;

  const cambiar = (setter) => (valor) => { setter(valor); setSucio(true); };

  // Aviso del navegador si intenta cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!sucio) return undefined;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sucio]);

  const payload = { asunto, cuerpo_html: cuerpo, destinatarios, estilo };

  /** Guarda el borrador (lo crea la primera vez) y devuelve su id. */
  const guardar = async ({ silencioso = false } = {}) => {
    const resp = id
      ? await actualizar.mutateAsync({ id, ...payload })
      : await crear.mutateAsync(payload);
    const idGuardado = id ?? resp.data.id;
    if (!id) {
      setId(idGuardado);
      window.history.replaceState(null, '', `/correos/${idGuardado}`); // el borrador ya tiene su dirección, sin recargar el editor
    }
    setSucio(false);
    if (!silencioso) toast.success('Borrador guardado');
    return idGuardado;
  };

  const intentar = async (accion) => {
    try { return await accion(); } catch { return null; } // los errores ya se muestran con toast desde los hooks
  };

  const alGuardar = () => intentar(() => guardar());

  const alProbar = () => intentar(async () => {
    if (!asunto.trim()) { toast.error('Escribe un asunto antes de mandar la prueba'); return; }
    const idGuardado = await guardar({ silencioso: true });
    await prueba.mutateAsync({ id: idGuardado, para: emailPrueba.trim() });
  });

  const alConfirmarEnvio = () => intentar(async () => {
    const idGuardado = await guardar({ silencioso: true });
    await enviar.mutateAsync({ id: idGuardado, destinatarios, ...(destinatarios === 'SELECCION' ? { ids } : {}) });
    setSucio(false);
    navigate(`/correos/${idGuardado}`, { replace: true });
  });

  const abrirConfirmacion = () => {
    if (!asunto.trim()) { toast.error('Escribe un asunto'); return; }
    if (!cuerpo.trim()) { toast.error('Escribe el mensaje del correo'); return; }
    if (destinatarios === 'SELECCION' && ids.length === 0) { toast.error('Marca al menos un estudiante'); return; }
    if (!conteo || conteo.recibiran === 0) { toast.error('Nadie de esta selección tiene un correo al que enviar'); return; }
    setConfirmar(true);
  };

  const sinServidor = servidor && !servidor.configurado;
  const guardando = crear.isPending || actualizar.isPending;
  const cuantos = conteo?.recibiran ?? 0;
  const tope = servidor?.limiteDiario;

  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/correos')} className="mb-3 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-rose">
          <ArrowLeft className="h-4 w-4" /> Volver a Correos
        </button>
        <PageHeader title={id ? 'Editar borrador' : 'Nuevo correo'} />
      </div>

      {sinServidor && (
        <div className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>El servidor todavía no puede enviar correos. Puedes redactar y guardar, pero la prueba y el envío están desactivados.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Card watermark={false}>
            <div className="space-y-4">
              <Input label="Asunto" value={asunto} onChange={(e) => { setAsunto(e.target.value); setSucio(true); }} maxLength={200} placeholder="Por ejemplo: Te invitamos a nuestra clase abierta" data-testid="correo-asunto" />
              <div>
                <p className="mb-2 text-sm text-text-secondary">Mensaje</p>
                <EditorCorreo valorInicial={correo?.cuerpo_html} onChange={cambiar(setCuerpo)} />
                <p className="mt-2 text-xs text-text-secondary">Escribe <code className="rounded bg-rose-light px-1">{'{nombre}'}</code> donde quieras saludar a cada estudiante por su nombre. Arriba del mensaje irá el logo de la academia y al pie el enlace para no recibir más correos.</p>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card watermark={false}>
            <h3 className="mb-1 text-lg font-semibold text-text-primary">Estilo del correo</h3>
            <p className="mb-3 text-xs text-text-secondary">El simple se ve como un correo personal y suele llegar más a la bandeja principal.</p>
            <div role="radiogroup" aria-label="Estilo del correo" className="space-y-2">
              {[
                { value: 'MARCA', label: 'De la marca', ayuda: 'Con el logo arriba y un marco de colores. Para novedades.' },
                { value: 'SIMPLE', label: 'Simple', ayuda: 'Solo texto, sin logo ni marco. Para avisos y recordatorios personales.' },
              ].map((o) => (
                <label key={o.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${estilo === o.value ? 'border-rose bg-rose-light/60' : 'border-border hover:bg-rose-light/30'}`}>
                  <input type="radio" name="estilo" value={o.value} checked={estilo === o.value} onChange={() => cambiar(setEstilo)(o.value)} className="mt-1 accent-[#C17A5E]" data-testid={`estilo-${o.value.toLowerCase()}`} />
                  <span>
                    <span className="block text-sm font-semibold text-text-primary">{o.label}</span>
                    <span className="block text-xs text-text-secondary">{o.ayuda}</span>
                  </span>
                </label>
              ))}
            </div>
          </Card>

          <Card watermark={false}>
            <h3 className="mb-4 text-lg font-semibold text-text-primary">¿A quién se envía?</h3>
            <SelectorDestinatarios
              destinatarios={destinatarios}
              onChangeDestinatarios={cambiar(setDestinatarios)}
              ids={ids}
              onChangeIds={(v) => { setIds(v); setSucio(true); }}
            />
          </Card>

          <Card watermark={false}>
            <h3 className="mb-1 text-lg font-semibold text-text-primary">Probar antes de enviar</h3>
            <p className="mb-3 text-xs text-text-secondary">Te manda una copia a tu correo para ver cómo llega.</p>
            <div className="space-y-3">
              <Input type="email" value={emailPrueba} onChange={(e) => setEmailPrueba(e.target.value)} placeholder="tucorreo@ejemplo.cl" aria-label="Correo para la prueba" data-testid="correo-prueba-email" />
              <Button variant="secondary" className="w-full" leftIcon={<FlaskConical className="h-4 w-4" />} onClick={alProbar} loading={prueba.isPending} disabled={sinServidor || !emailPrueba.trim()} data-testid="correo-enviar-prueba">
                Enviar prueba
              </Button>
            </div>
          </Card>

          <Card watermark={false}>
            <div className="space-y-3">
              <Button variant="secondary" className="w-full" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setVistaPrevia(true)} data-testid="correo-vista-previa">Vista previa</Button>
              <Button variant="secondary" className="w-full" leftIcon={<Save className="h-4 w-4" />} onClick={alGuardar} loading={guardando} data-testid="correo-guardar">Guardar borrador</Button>
              <Button className="w-full" leftIcon={<Send className="h-4 w-4" />} onClick={abrirConfirmacion} disabled={sinServidor} data-testid="correo-enviar">Enviar a {cuantos > 0 ? cuantos : ''} estudiante{cuantos === 1 ? '' : 's'}</Button>
              {sucio && <p className="text-center text-xs text-text-secondary">Hay cambios sin guardar.</p>}
            </div>
          </Card>
        </div>
      </div>

      <VistaPreviaCorreo isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} asunto={asunto} cuerpoHtml={cuerpo} estilo={estilo} />

      <ConfirmDialog
        isOpen={confirmar}
        title="¿Enviar este correo?"
        message={`“${asunto.trim()}” se enviará a ${cuantos} estudiante${cuantos === 1 ? '' : 's'}${tope ? `. Para cuidar que llegue a la bandeja de entrada, salen espaciados y como máximo ${tope} por día` : ''}. Una vez iniciado puedes cancelar lo que falte, pero lo ya enviado no se puede deshacer.`}
        onConfirm={() => { setConfirmar(false); alConfirmarEnvio(); }}
        onCancel={() => setConfirmar(false)}
        loading={enviar.isPending}
      />
    </div>
  );
}
