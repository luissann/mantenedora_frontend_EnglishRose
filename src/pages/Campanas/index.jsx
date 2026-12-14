import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Megaphone } from 'lucide-react';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Pagination } from '../../components/ui/Pagination';
import { Spinner } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';
import { EstadoCorreo } from '../../components/correos/EstadoCorreo';
import { CANAL_LABEL, DESTINATARIOS_LABEL, REPETICION_LABEL, canalesDe, fechaHoraChile, mensajeEliminarCampana, seRepite } from '../../components/campanas/comunes';
import { formatDateTime } from '../../utils/formatters';
import { useCampanas, useEstadoCampanas, useEliminarCampana } from '../../hooks/useCampanas';

const TABS = [
  { value: '', label: 'Todas' },
  { value: 'BORRADOR', label: 'Borradores' },
  { value: 'PROGRAMADA', label: 'Programadas' },
  { value: 'ENVIANDO', label: 'Enviando' },
  { value: 'COMPLETADO', label: 'Enviadas' },
  { value: 'CANCELADO', label: 'Canceladas' },
];

function resumenCanal(e) {
  if (!e?.total) return null;
  const partes = [`${e.ENVIADO} enviado(s)`];
  if (e.PENDIENTE + e.ENVIANDO) partes.push(`${e.PENDIENTE + e.ENVIANDO} en cola`);
  if (e.FALLIDO) partes.push(`${e.FALLIDO} fallido(s)`);
  return partes.join(', ');
}

function cuando(c) {
  const repite = seRepite(c) ? `Se repite ${REPETICION_LABEL[c.repeticion]}` : '';
  if (c.estado === 'PROGRAMADA') return `${repite ? `${repite} · próximo` : 'Sale'} ${fechaHoraChile(c.proximo_envio)}`;
  if (repite && c.estado === 'COMPLETADO') return `${repite} · ya terminó`;
  if (c.iniciado_en) return `${c.id_origen ? 'Envío automático ' : 'Enviada '}${formatDateTime(c.iniciado_en)}`;
  return c.nota || `Editada ${formatDateTime(c.updated_at)}`;
}

export default function CampanasPage() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [eliminar, setEliminar] = useState(null);

  const { data, isLoading } = useCampanas({ estado: estado || undefined, page, limit });
  const { data: estadoResp } = useEstadoCampanas();
  const eliminarCampana = useEliminarCampana();
  const campanas = data?.data || [];
  const servidor = estadoResp?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex-1"><PageHeader title="Campañas" /></div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/campanas/nueva')} data-testid="nueva-campana">Nueva campaña</Button>
      </div>

      <p className="text-sm text-text-secondary">Escribe un mensaje una vez y mándalo a tus estudiantes por WhatsApp, por correo o por los dos.</p>

      {servidor?.whatsapp.modo === 'simulado' && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900" data-testid="aviso-modo-prueba">Modo de prueba: los WhatsApp no salen de verdad, solo se simulan.</div>
      )}
      {servidor && !servidor.whatsapp.conectado && (
        <div className="rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900" role="alert">WhatsApp no está conectado. Los mensajes en cola esperan hasta que vuelva.</div>
      )}

      <FilterTabs tabs={TABS} activeTab={estado} onChange={(v) => { setEstado(v); setPage(1); }} />

      {isLoading ? (
        <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>
      ) : campanas.length === 0 ? (
        <EmptyState
          title={estado ? 'No hay campañas en esta categoría' : 'Aún no has creado ninguna campaña'}
          subtitle="Las invitaciones, recordatorios y avisos para todos quedan guardados acá."
          actionLabel="Crear la primera"
          onAction={() => navigate('/campanas/nueva')}
        />
      ) : (
        <>
          <ul className="space-y-3" data-testid="lista-campanas">
            {campanas.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-3xl border border-border bg-white p-4 shadow-sm transition hover:bg-rose-light/20 sm:p-5">
                <button type="button" onClick={() => navigate(`/campanas/${c.id}`)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                  <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-light text-rose sm:flex"><Megaphone className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="truncate text-base font-semibold text-text-primary">{c.titulo || '(sin título)'}</span>
                      <EstadoCorreo estado={c.estado} />
                    </span>
                    <span className="mt-1 block text-sm text-text-secondary">
                      {canalesDe(c).map((canal) => {
                        const r = resumenCanal(c.envios?.[canal]);
                        return r ? `${CANAL_LABEL[canal]}: ${r}` : CANAL_LABEL[canal];
                      }).join(' · ')}
                    </span>
                    <span className="mt-0.5 block text-xs text-text-secondary">
                      {DESTINATARIOS_LABEL[c.destinatarios]} · {cuando(c)}
                    </span>
                  </span>
                </button>
                {c.estado !== 'ENVIANDO' && (
                  <Button size="sm" variant="ghost" aria-label={`Eliminar campaña ${c.titulo || ''}`} leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => setEliminar(c)}>
                    <span className="hidden text-red-600 sm:inline">Eliminar</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <Pagination pagination={data?.pagination || {}} onPageChange={setPage} onLimitChange={setLimit} />
        </>
      )}

      <ConfirmDialog
        isOpen={!!eliminar}
        title={eliminar?.estado === 'BORRADOR' ? 'Eliminar borrador' : 'Eliminar campaña'}
        message={mensajeEliminarCampana(eliminar)}
        onConfirm={() => { eliminarCampana.mutate(eliminar.id); setEliminar(null); }}
        onCancel={() => setEliminar(null)}
        loading={eliminarCampana.isPending}
      />
    </div>
  );
}
