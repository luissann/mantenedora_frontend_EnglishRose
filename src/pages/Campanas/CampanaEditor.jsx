import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, Save, Send, FlaskConical, AlertTriangle, MessageCircle, Mail, ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/shared/PageHeader';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { EditorCorreo } from '../../components/correos/EditorCorreo';
import { SelectorEstudiantesCampana } from '../../components/campanas/SelectorEstudiantesCampana';
import { VistaPreviaCampana } from '../../components/campanas/VistaPreviaCampana';
import { CuandoEnviar } from '../../components/campanas/CuandoEnviar';
import { hoyEnChile } from '../../components/campanas/comunes';
import { previsualizarCampana, subirImagenCampana } from '../../api/campanas';
import {
  useEstadoCampanas, useContarCampana, useCrearCampana, useActualizarCampana, useEnviarPruebaCampana, useEnviarCampana, useProgramarCampana,
} from '../../hooks/useCampanas';
import useAuthStore from '../../store/authStore';

const CANALES = [
  { clave: 'whatsapp', nombre: 'WhatsApp', icono: MessageCircle, ayuda: 'Un mensaje con la imagen y el texto. Sale desde el número de la academia.' },
  { clave: 'correo', nombre: 'Correo', icono: Mail, ayuda: 'Con el logo, el formato y la imagen. El título es el asunto.' },
];

/** Redacta una campaña nueva o retoma un borrador. `campana` es el borrador cargado (o undefined si es nueva). */
export default function CampanaEditor({ campana }) {
  const navigate = useNavigate();
  const usuario = useAuthStore((s) => s.user ?? s.usuario);
  const [id, setId] = useState(campana?.id ?? null);
  const [titulo, setTitulo] = useState(campana?.titulo ?? '');
  const [cuerpo, setCuerpo] = useState(campana?.cuerpo_html ?? '');
  const [imagen, setImagen] = useState(campana?.imagen ? { archivo: campana.imagen, url: campana.imagen_url } : null);
  const [canales, setCanales] = useState({ whatsapp: campana?.canal_whatsapp ?? true, correo: campana?.canal_correo ?? true });
  const [ajustado, setAjustado] = useState(!!campana?.texto_whatsapp);
  const [textoWa, setTextoWa] = useState(campana?.texto_whatsapp ?? '');
  const [destinatarios, setDestinatarios] = useState(campana?.destinatarios ?? 'ACTIVOS');
  const [ids, setIds] = useState(campana?.seleccion ?? []);
  const plan = campana?.programacion;
  const [cuando, setCuando] = useState({
    modo: plan ? (plan.repeticion === 'NO' ? 'FECHA' : 'REPETIR') : 'AHORA',
    fecha: plan?.fecha ?? '',
    hora: plan?.hora ?? '10:00',
    repeticion: plan && plan.repeticion !== 'NO' ? plan.repeticion : 'SEMANAL',
    hasta: plan?.hasta ?? '',
  });
  const programado = cuando.modo !== 'AHORA';
  const [sucio, setSucio] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [emailPrueba, setEmailPrueba] = useState(usuario?.email || '');
  const [telefonoPrueba, setTelefonoPrueba] = useState('');
  const inputImagen = useRef(null);

  const { data: estadoResp } = useEstadoCampanas();
  const servidor = estadoResp?.data;
  const crear = useCrearCampana();
  const actualizar = useActualizarCampana();
  const prueba = useEnviarPruebaCampana();
  const enviar = useEnviarCampana();
  const programar = useProgramarCampana();
  const conteo = useContarCampana(destinatarios, ids, destinatarios !== 'SELECCION' || ids.length > 0).data?.data;

  const marcar = () => setSucio(true);

  useEffect(() => {
    if (!sucio) return undefined;
    const aviso = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sucio]);

  const payload = {
    titulo,
    cuerpo_html: cuerpo,
    imagen: imagen?.archivo ?? null,
    canal_whatsapp: canales.whatsapp,
    canal_correo: canales.correo,
    texto_whatsapp: ajustado ? textoWa : null,
    destinatarios,
    ids: destinatarios === 'SELECCION' ? ids : [],
  };

  /** Guarda el borrador (lo crea la primera vez) y devuelve su id. */
  const guardar = async ({ silencioso = false } = {}) => {
    const resp = id ? await actualizar.mutateAsync({ id, ...payload }) : await crear.mutateAsync(payload);
    const idGuardado = id ?? resp.data.id;
    if (!id) {
      setId(idGuardado);
      window.history.replaceState(null, '', `/campanas/${idGuardado}`);
    }
    setSucio(false);
    if (!silencioso) toast.success('Borrador guardado');
    return idGuardado;
  };

  const intentar = async (accion) => {
    try { return await accion(); } catch { return null; } // los errores ya se muestran con toast desde los hooks
  };

  const subirImagen = async (e) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) { toast.error('La imagen pesa más de 5 MB. Usa una más liviana.'); return; }
    setSubiendo(true);
    try {
      const resp = await subirImagenCampana(archivo);
      setImagen(resp.data);
      marcar();
    } catch (error) {
      toast.error(error.response?.data?.message || 'No se pudo subir la imagen');
    } finally {
      setSubiendo(false);
    }
  };

  /** Copia al cuadro de ajuste el texto que saldría del mensaje, para retocarlo. */
  const copiarDelMensaje = () => intentar(async () => {
    const r = await previsualizarCampana({ cuerpo_html: cuerpo });
    setTextoWa(r.data.whatsapp.textoDelMensaje);
    setAjustado(true);
    marcar();
  });

  const validar = () => {
    if (!canales.whatsapp && !canales.correo) return 'Marca al menos un canal: WhatsApp o correo';
    if (!titulo.trim()) return 'Escribe un título';
    if (!cuerpo.trim() && !imagen && !(ajustado && textoWa.trim())) return 'Escribe el mensaje o sube una imagen';
    return null;
  };

  const alProbar = () => intentar(async () => {
    const falta = validar();
    if (falta) { toast.error(falta); return; }
    const email = canales.correo ? emailPrueba.trim() : '';
    const telefono = canales.whatsapp ? telefonoPrueba.trim() : '';
    if (!email && !telefono) { toast.error('Escribe a dónde mandar la prueba'); return; }
    const idGuardado = await guardar({ silencioso: true });
    await prueba.mutateAsync({ id: idGuardado, ...(email ? { email } : {}), ...(telefono ? { telefono } : {}) });
  });

  const cuantosWa = canales.whatsapp ? conteo?.whatsapp ?? 0 : 0;
  const cuantosMail = canales.correo ? conteo?.correo ?? 0 : 0;

  const abrirConfirmacion = () => {
    const falta = validar();
    if (falta) { toast.error(falta); return; }
    if (destinatarios === 'SELECCION' && ids.length === 0) { toast.error('Marca al menos un estudiante'); return; }
    if (cuantosWa + cuantosMail === 0) { toast.error('Nadie de esta selección puede recibirla por los canales marcados'); return; }
    if (programado && (!cuando.fecha || !cuando.hora)) { toast.error('Elige la fecha y la hora del envío'); return; }
    if (programado && cuando.fecha < hoyEnChile()) { toast.error('Esa fecha ya pasó'); return; }
    setConfirmar(true);
  };

  const alConfirmarEnvio = () => intentar(async () => {
    const idGuardado = await guardar({ silencioso: true });
    const aQuien = { id: idGuardado, destinatarios, ...(destinatarios === 'SELECCION' ? { ids } : {}) };
    if (programado) {
      const repite = cuando.modo === 'REPETIR';
      await programar.mutateAsync({ ...aQuien, fecha: cuando.fecha, hora: cuando.hora, repeticion: repite ? cuando.repeticion : 'NO', hasta: repite ? cuando.hasta || null : null });
    } else {
      await enviar.mutateAsync(aQuien);
    }
    setSucio(false);
    navigate(`/campanas/${idGuardado}`, { replace: true });
  });

  const detalleEnvio = [
    canales.whatsapp && `${cuantosWa} por WhatsApp`,
    canales.correo && `${cuantosMail} por correo`,
  ].filter(Boolean).join(' y ');

  const sinWhatsapp = canales.whatsapp && servidor && !servidor.whatsapp.conectado;
  const sinCorreo = canales.correo && servidor && !servidor.correo.configurado;

  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/campanas')} className="mb-3 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-rose">
          <ArrowLeft className="h-4 w-4" /> Volver a Campañas
        </button>
        <PageHeader title={id ? 'Editar campaña' : 'Nueva campaña'} />
      </div>

      {campana?.nota && (
        <div className="rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900" role="alert">{campana.nota}</div>
      )}

      {(sinWhatsapp || sinCorreo) && (
        <div className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{sinWhatsapp && 'WhatsApp no está conectado en este momento. '}{sinCorreo && 'El envío de correos no está configurado. '}Puedes redactar y guardar.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Card watermark={false}>
            <h3 className="mb-3 text-lg font-semibold text-text-primary">¿Por dónde se envía?</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {CANALES.map(({ clave, nombre, icono: Icono, ayuda }) => (
                <label key={clave} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${canales[clave] ? 'border-rose bg-rose-light/60' : 'border-border hover:bg-rose-light/30'}`}>
                  <input type="checkbox" checked={canales[clave]} onChange={() => { setCanales((c) => ({ ...c, [clave]: !c[clave] })); marcar(); }} className="mt-1 accent-[#C17A5E]" data-testid={`canal-${clave}`} />
                  <span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-text-primary"><Icono className="h-4 w-4" /> {nombre}</span>
                    <span className="block text-xs text-text-secondary">{ayuda}</span>
                  </span>
                </label>
              ))}
            </div>
          </Card>

          <Card watermark={false}>
            <div className="space-y-4">
              <Input label="Título" value={titulo} onChange={(e) => { setTitulo(e.target.value); marcar(); }} maxLength={200} placeholder="Por ejemplo: Invitación a la clase abierta" data-testid="campana-titulo" />

              <div>
                <p className="mb-2 text-sm text-text-secondary">Imagen (opcional)</p>
                {imagen ? (
                  <div className="flex flex-wrap items-end gap-3">
                    <img src={imagen.url} alt="Imagen de la campaña" className="max-h-48 rounded-2xl border border-border" />
                    <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => { setImagen(null); marcar(); }}>Quitar</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary" leftIcon={<ImagePlus className="h-4 w-4" />} onClick={() => inputImagen.current?.click()} loading={subiendo}>Subir imagen</Button>
                )}
                <input ref={inputImagen} type="file" accept="image/jpeg,image/png" className="hidden" onChange={subirImagen} data-testid="campana-imagen" />
              </div>

              <div>
                <p className="mb-2 text-sm text-text-secondary">Mensaje</p>
                <EditorCorreo valorInicial={campana?.cuerpo_html} onChange={(v) => { setCuerpo(v); marcar(); }} />
                <p className="mt-2 text-xs text-text-secondary">
                  Escribe <code className="rounded bg-rose-light px-1">{'{nombre}'}</code> para saludar a cada estudiante.
                  {canales.whatsapp && ' A WhatsApp pasan el texto, la negrita, la cursiva y los enlaces; los colores y las imágenes puestas dentro del texto solo salen en el correo.'}
                </p>
              </div>

              {canales.whatsapp && (
                <div className="rounded-2xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text-primary">Texto de WhatsApp</p>
                    {ajustado ? (
                      <span className="flex gap-3 text-xs">
                        <button type="button" onClick={copiarDelMensaje} className="font-semibold text-rose hover:underline">Volver a copiar del mensaje</button>
                        <button type="button" onClick={() => { setAjustado(false); setTextoWa(''); marcar(); }} className="text-text-secondary hover:underline">Quitar el ajuste</button>
                      </span>
                    ) : (
                      <button type="button" onClick={copiarDelMensaje} className="text-xs font-semibold text-rose hover:underline" data-testid="ajustar-whatsapp">Ajustar solo para WhatsApp</button>
                    )}
                  </div>
                  {ajustado ? (
                    <textarea value={textoWa} onChange={(e) => { setTextoWa(e.target.value); marcar(); }} rows={6} maxLength={4000} aria-label="Texto de WhatsApp" className="mt-3 w-full rounded-2xl border border-border-input bg-white px-4 py-3 text-sm text-text-primary outline-none focus:border-rose" data-testid="texto-whatsapp" />
                  ) : (
                    <p className="mt-1 text-xs text-text-secondary">Se copia solo del mensaje. Ajústalo si quieres que por WhatsApp diga algo más corto.</p>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card watermark={false}>
            <h3 className="mb-4 text-lg font-semibold text-text-primary">¿A quién se envía?</h3>
            <SelectorEstudiantesCampana
              destinatarios={destinatarios}
              onChangeDestinatarios={(v) => { setDestinatarios(v); marcar(); }}
              ids={ids}
              onChangeIds={(v) => { setIds(v); marcar(); }}
              canales={canales}
              conteo={conteo}
            />
          </Card>

          <Card watermark={false}>
            <h3 className="mb-4 text-lg font-semibold text-text-primary">¿Cuándo se envía?</h3>
            <CuandoEnviar valor={cuando} onChange={(v) => { setCuando(v); marcar(); }} />
          </Card>

          <Card watermark={false}>
            <h3 className="mb-1 text-lg font-semibold text-text-primary">Probar antes de enviar</h3>
            <p className="mb-3 text-xs text-text-secondary">Te manda una copia para ver cómo llega.</p>
            <div className="space-y-3">
              {canales.whatsapp && <Input type="tel" value={telefonoPrueba} onChange={(e) => setTelefonoPrueba(e.target.value)} placeholder="Tu WhatsApp, ej: +56 9 1234 5678" aria-label="Teléfono para la prueba" data-testid="campana-prueba-telefono" />}
              {canales.correo && <Input type="email" value={emailPrueba} onChange={(e) => setEmailPrueba(e.target.value)} placeholder="tucorreo@ejemplo.cl" aria-label="Correo para la prueba" data-testid="campana-prueba-email" />}
              <Button variant="secondary" className="w-full" leftIcon={<FlaskConical className="h-4 w-4" />} onClick={alProbar} loading={prueba.isPending} disabled={!canales.whatsapp && !canales.correo} data-testid="campana-probar">Enviar prueba</Button>
            </div>
          </Card>

          <Card watermark={false}>
            <div className="space-y-3">
              <Button variant="secondary" className="w-full" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setVistaPrevia(true)} disabled={!canales.whatsapp && !canales.correo} data-testid="campana-vista-previa">Vista previa</Button>
              <Button variant="secondary" className="w-full" leftIcon={<Save className="h-4 w-4" />} onClick={() => intentar(() => guardar())} loading={crear.isPending || actualizar.isPending} data-testid="campana-guardar">Guardar borrador</Button>
              <Button className="w-full" leftIcon={<Send className="h-4 w-4" />} onClick={abrirConfirmacion} disabled={(!programado && sinWhatsapp) || sinCorreo} data-testid="campana-enviar">{programado ? 'Programar envío' : 'Enviar campaña'}</Button>
              {sucio && <p className="text-center text-xs text-text-secondary">Hay cambios sin guardar.</p>}
            </div>
          </Card>
        </div>
      </div>

      <VistaPreviaCampana isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} datos={payload} />

      <ConfirmDialog
        isOpen={confirmar}
        title={programado ? '¿Programar esta campaña?' : '¿Enviar esta campaña?'}
        message={programado
          ? `“${titulo.trim()}” saldrá sola ${cuando.modo === 'REPETIR' ? 'cada vez que toque' : 'en la fecha elegida'}. Hoy serían ${detalleEnvio}. Puedes detenerla antes de que salga.`
          : `“${titulo.trim()}” se enviará: ${detalleEnvio}. Los mensajes salen de a uno y espaciados, con un máximo por día. Puedes cancelar lo que falte, pero lo ya enviado no se puede deshacer.`}
        onConfirm={() => { setConfirmar(false); alConfirmarEnvio(); }}
        onCancel={() => setConfirmar(false)}
        loading={enviar.isPending || programar.isPending}
      />
    </div>
  );
}
