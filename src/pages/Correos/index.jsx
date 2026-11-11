import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Mail, AlertTriangle } from 'lucide-react';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Pagination } from '../../components/ui/Pagination';
import { Spinner } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';
import { EstadoCorreo, DESTINATARIOS_LABEL, mensajeEliminar } from '../../components/correos/EstadoCorreo';
import { formatDateTime } from '../../utils/formatters';
import { useCorreos, useEstadoCorreos, useEliminarCorreo } from '../../hooks/useCorreos';

const TABS = [
  { value: '', label: 'Todos' },
  { value: 'BORRADOR', label: 'Borradores' },
  { value: 'ENVIANDO', label: 'Enviando' },
  { value: 'COMPLETADO', label: 'Enviados' },
  { value: 'CANCELADO', label: 'Cancelados' },
];

export function ResumenEnvios({ envios }) {
  if (!envios || envios.total === 0) return <span className="text-text-secondary">Sin envíos todavía</span>;
  const partes = [];
  if (envios.ENVIADO) partes.push(`${envios.ENVIADO} enviado${envios.ENVIADO === 1 ? '' : 's'}`);
  if (envios.PENDIENTE + envios.ENVIANDO) partes.push(`${envios.PENDIENTE + envios.ENVIANDO} en cola`);
  if (envios.FALLIDO) partes.push(`${envios.FALLIDO} fallido${envios.FALLIDO === 1 ? '' : 's'}`);
  if (envios.OMITIDO) partes.push(`${envios.OMITIDO} omitido${envios.OMITIDO === 1 ? '' : 's'}`);
  return (
    <span className="text-text-secondary">
      {partes.map((p, i) => (
        <span key={p}>{i > 0 && ' · '}<span className={p.includes('fallido') ? 'font-semibold text-red-600' : ''}>{p}</span></span>
      ))}
    </span>
  );
}

export default function CorreosPage() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [eliminar, setEliminar] = useState(null); // el correo que se va a eliminar (pide confirmación)

  const { data, isLoading } = useCorreos({ estado: estado || undefined, page, limit });
  const { data: estadoResp } = useEstadoCorreos();
  const eliminarCorreo = useEliminarCorreo();

  const correos = data?.data || [];
  const pagination = data?.pagination || {};
  const servidor = estadoResp?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex-1"><PageHeader title="Correos" /></div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/correos/nuevo')} data-testid="nuevo-correo">Nuevo correo</Button>
      </div>

      <p className="text-sm text-text-secondary">
        Escribe un correo con formato e imágenes y envíalo a tus estudiantes. Sale desde <strong>{servidor?.remitente || 'el correo de la academia'}</strong>, espaciado para que llegue a la bandeja de entrada.
      </p>

      {servidor && !servidor.configurado && (
        <div className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>El servidor todavía no está configurado para enviar correos. Puedes redactar borradores y ver cómo quedan, pero el envío se activa cuando se termine la configuración.</span>
        </div>
      )}
      {servidor?.configurado && servidor.modo === 'json' && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">Modo de prueba: los correos no salen de verdad, solo se simulan.</div>
      )}

      <FilterTabs tabs={TABS} activeTab={estado} onChange={(v) => { setEstado(v); setPage(1); }} />

      {isLoading ? (
        <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>
      ) : correos.length === 0 ? (
        <EmptyState
          title={estado ? 'No hay correos en esta categoría' : 'Aún no has escrito ningún correo'}
          subtitle="Las invitaciones, recordatorios y avisos que mandes quedarán guardados acá."
          actionLabel="Escribir el primero"
          onAction={() => navigate('/correos/nuevo')}
        />
      ) : (
        <>
          <ul className="space-y-3" data-testid="lista-correos">
            {correos.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-3xl border border-border bg-white p-4 shadow-sm transition hover:bg-rose-light/20 sm:p-5">
                <button type="button" onClick={() => navigate(`/correos/${c.id}`)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                  <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-light text-rose sm:flex"><Mail className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="truncate text-base font-semibold text-text-primary">{c.asunto || '(sin asunto)'}</span>
                      <EstadoCorreo estado={c.estado} />
                    </span>
                    <span className="mt-1 block text-sm"><ResumenEnvios envios={c.envios} /></span>
                    <span className="mt-0.5 block text-xs text-text-secondary">
                      {DESTINATARIOS_LABEL[c.destinatarios] || ''} · {c.iniciado_en ? `Enviado ${formatDateTime(c.iniciado_en)}` : `Editado ${formatDateTime(c.updated_at)}`}
                    </span>
                  </span>
                </button>
                {/* Se puede eliminar todo menos lo que se está enviando (primero hay que cancelar ese envío). */}
                {c.estado !== 'ENVIANDO' && (
                  <Button size="sm" variant="ghost" aria-label={`Eliminar correo ${c.asunto || ''}`} leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => setEliminar(c)}>
                    <span className="hidden text-red-600 sm:inline">Eliminar</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <Pagination pagination={pagination} onPageChange={setPage} onLimitChange={setLimit} />
        </>
      )}

      <ConfirmDialog
        isOpen={!!eliminar}
        title={eliminar?.estado === 'BORRADOR' ? 'Eliminar borrador' : 'Eliminar correo'}
        message={mensajeEliminar(eliminar)}
        onConfirm={() => { eliminarCorreo.mutate(eliminar.id); setEliminar(null); }}
        onCancel={() => setEliminar(null)}
        loading={eliminarCorreo.isPending}
      />
    </div>
  );
}
