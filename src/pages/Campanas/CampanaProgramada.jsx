import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/shared/PageHeader';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EstadoCorreo } from '../../components/correos/EstadoCorreo';
import { VistaPreviaCampana } from '../../components/campanas/VistaPreviaCampana';
import {
  CANAL_LABEL, DESTINATARIOS_LABEL, REPETICION_LABEL, canalesDe, contenidoDe, fechaCorta, fechaHoraChile, mensajeEliminarCampana, seRepite,
} from '../../components/campanas/comunes';
import { useCrearCampana, useDesprogramarCampana, useEliminarCampana } from '../../hooks/useCampanas';

const resultado = (envio) => canalesDe(envio)
  .map((canal) => {
    const e = envio.envios?.[canal];
    if (!e?.total) return `${CANAL_LABEL[canal]}: sin destinatarios`;
    const cola = e.PENDIENTE + e.ENVIANDO;
    return `${CANAL_LABEL[canal]}: ${e.ENVIADO} enviado(s)${cola ? `, ${cola} en cola` : ''}${e.FALLIDO ? `, ${e.FALLIDO} fallido(s)` : ''}`;
  })
  .join(' · ');

/** Campaña que espera su hora, o que se repite: cuándo sale y qué pasó las veces anteriores. */
export default function CampanaProgramada({ campana }) {
  const navigate = useNavigate();
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const desprogramar = useDesprogramarCampana();
  const duplicar = useCrearCampana();
  const eliminar = useEliminarCampana();

  const programada = campana.estado === 'PROGRAMADA';
  const contenido = contenidoDe(campana);
  const anteriores = campana.envios_anteriores ?? [];
  const hasta = campana.programacion?.hasta;

  const usarDeNuevo = async () => {
    try {
      const resp = await duplicar.mutateAsync(contenido);
      navigate(`/campanas/${resp.data.id}`);
    } catch { /* el error ya se muestra */ }
  };

  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/campanas')} className="mb-3 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-rose">
          <ArrowLeft className="h-4 w-4" /> Volver a Campañas
        </button>
        <PageHeader title={programada ? 'Campaña programada' : 'Campaña repetida'} />
      </div>

      <Card watermark={false}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="break-words text-xl font-semibold text-text-primary" data-testid="detalle-titulo">{campana.titulo}</h2>
              <EstadoCorreo estado={campana.estado} />
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              {DESTINATARIOS_LABEL[campana.destinatarios]} · {canalesDe(campana).map((c) => CANAL_LABEL[c]).join(' y ')}
              {seRepite(campana) && ` · se repite ${REPETICION_LABEL[campana.repeticion]}${hasta ? ` hasta el ${fechaCorta(hasta)}` : ''}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setVistaPrevia(true)}>Ver mensaje</Button>
            {programada ? (
              <Button size="sm" variant="secondary" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => desprogramar.mutate(campana.id)} loading={desprogramar.isPending} data-testid="detener-programacion">Detener y editar</Button>
            ) : (
              <Button size="sm" variant="secondary" leftIcon={<Copy className="h-4 w-4" />} onClick={usarDeNuevo} loading={duplicar.isPending}>Usar de nuevo</Button>
            )}
            <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => setConfirmarEliminar(true)}><span className="text-red-600">Eliminar</span></Button>
          </div>
        </div>

        {programada && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#FBF7F2] px-4 py-3" data-testid="proximo-envio">
            <CalendarClock className="h-5 w-5 shrink-0 text-rose" />
            <p className="text-sm text-text-primary">Próximo envío: <span className="font-semibold">{fechaHoraChile(campana.proximo_envio)}</span> (hora de Chile)</p>
          </div>
        )}
        {campana.nota && <p className="mt-3 text-sm text-yellow-900" role="alert">{campana.nota}</p>}
      </Card>

      {seRepite(campana) && (
        <Card watermark={false}>
          <h3 className="mb-3 text-lg font-semibold text-text-primary">Envíos anteriores</h3>
          {anteriores.length === 0 ? (
            <p className="text-sm text-text-secondary">Todavía no ha salido ninguno.</p>
          ) : (
            <ul className="divide-y divide-border">
              {anteriores.map((e) => (
                <li key={e.id}>
                  <Link to={`/campanas/${e.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-rose">
                    <span className="text-sm font-medium">{fechaHoraChile(e.iniciado_en)}</span>
                    <span className="text-xs text-text-secondary">{resultado(e)}</span>
                    <EstadoCorreo estado={e.estado} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <VistaPreviaCampana isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} datos={contenido} />
      <ConfirmDialog
        isOpen={confirmarEliminar}
        title="Eliminar campaña"
        message={mensajeEliminarCampana(campana)}
        onConfirm={() => { setConfirmarEliminar(false); eliminar.mutate(campana.id, { onSuccess: () => navigate('/campanas', { replace: true }) }); }}
        onCancel={() => setConfirmarEliminar(false)}
        loading={eliminar.isPending}
      />
    </div>
  );
}
