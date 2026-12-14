import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Ban, Copy, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/shared/PageHeader';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Pagination } from '../../components/ui/Pagination';
import { Table } from '../../components/ui/Table';
import { EstadoCorreo, EstadoEnvio } from '../../components/correos/EstadoCorreo';
import { VistaPreviaCampana } from '../../components/campanas/VistaPreviaCampana';
import { CANAL_LABEL, DESTINATARIOS_LABEL, canalesDe, contenidoDe, mensajeEliminarCampana } from '../../components/campanas/comunes';
import { formatDateTime } from '../../utils/formatters';
import { useEnviosCampana, useCancelarCampana, useReintentarCampana, useCrearCampana, useEliminarCampana } from '../../hooks/useCampanas';

const VACIO = { total: 0, PENDIENTE: 0, ENVIANDO: 0, ENVIADO: 0, FALLIDO: 0, OMITIDO: 0 };

function AvanceCanal({ canal, e }) {
  const aEnviar = e.total - e.OMITIDO;
  const hechos = e.ENVIADO + e.FALLIDO;
  const avance = aEnviar > 0 ? Math.round((hechos / aEnviar) * 100) : 100;
  return (
    <div className="rounded-2xl bg-[#FBF7F2] px-4 py-3" data-testid={`avance-${canal.toLowerCase()}`}>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold text-text-primary">{CANAL_LABEL[canal]}</span>
        <span className="text-text-secondary">{hechos} de {aEnviar}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-rose-light" role="progressbar" aria-label={`Avance ${CANAL_LABEL[canal]}`} aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-rose transition-all" style={{ width: `${avance}%` }} />
      </div>
      <p className="mt-2 text-xs text-text-secondary">
        {e.ENVIADO} enviados · {e.PENDIENTE + e.ENVIANDO} en cola · <span className={e.FALLIDO ? 'font-semibold text-red-600' : ''}>{e.FALLIDO} fallidos</span> · {e.OMITIDO} omitidos
      </p>
    </div>
  );
}

/** Campaña ya enviada (o en proceso): avance por canal, resultado por estudiante y acciones. */
export default function CampanaDetalle({ campana }) {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [dialogo, setDialogo] = useState(null); // 'cancelar' | 'eliminar'
  const [vistaPrevia, setVistaPrevia] = useState(false);

  const enviando = campana.estado === 'ENVIANDO';
  const canales = canalesDe(campana);
  const porCanal = (canal) => campana.envios?.[canal] || VACIO;
  const suma = (clave) => canales.reduce((n, c) => n + porCanal(c)[clave], 0);

  const { data, isLoading } = useEnviosCampana(campana.id, { estado: filtro || undefined, page, limit }, enviando);
  const cancelarMut = useCancelarCampana();
  const reintentarMut = useReintentarCampana();
  const duplicarMut = useCrearCampana();
  const eliminarMut = useEliminarCampana();

  const contenido = contenidoDe(campana);

  const duplicar = async () => {
    try {
      const resp = await duplicarMut.mutateAsync(contenido);
      navigate(`/campanas/${resp.data.id}`);
    } catch { /* el error ya se muestra */ }
  };

  const tabs = [
    { value: '', label: `Todos (${suma('total')})` },
    { value: 'ENVIADO', label: `Enviados (${suma('ENVIADO')})` },
    { value: 'PENDIENTE', label: `En cola (${suma('PENDIENTE')})` },
    { value: 'FALLIDO', label: `Fallidos (${suma('FALLIDO')})` },
    { value: 'OMITIDO', label: `Omitidos (${suma('OMITIDO')})` },
  ];

  const columnas = [
    { key: 'nombre', label: 'Estudiante', render: (r) => <span className="font-medium">{r.nombre}</span> },
    { key: 'canal', label: 'Canal', render: (r) => <span className="text-text-secondary">{CANAL_LABEL[r.canal]}</span> },
    { key: 'destino', label: 'Enviado a', render: (r) => <span className="break-all text-text-secondary">{r.destino || '—'}</span> },
    { key: 'estado', label: 'Estado', render: (r) => <EstadoEnvio estado={r.estado} /> },
    { key: 'motivo', label: 'Detalle', render: (r) => <span className="text-text-secondary">{r.motivo || (r.enviado_en ? formatDateTime(r.enviado_en) : '')}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/campanas')} className="mb-3 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-rose">
          <ArrowLeft className="h-4 w-4" /> Volver a Campañas
        </button>
        <PageHeader title="Detalle de la campaña" />
      </div>

      <Card watermark={false}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="break-words text-xl font-semibold text-text-primary" data-testid="detalle-titulo">{campana.titulo}</h2>
              <EstadoCorreo estado={campana.estado} />
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              {DESTINATARIOS_LABEL[campana.destinatarios]} · iniciada {formatDateTime(campana.iniciado_en)}
              {campana.finalizado_en && ` · terminó ${formatDateTime(campana.finalizado_en)}`}
            </p>
            {campana.origen && (
              <p className="mt-1 text-sm text-text-secondary">Envío automático de <Link to={`/campanas/${campana.origen.id}`} className="font-semibold text-rose hover:underline">{campana.origen.titulo}</Link></p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setVistaPrevia(true)}>Ver mensaje</Button>
            <Button size="sm" variant="secondary" leftIcon={<Copy className="h-4 w-4" />} onClick={duplicar} loading={duplicarMut.isPending}>Usar de nuevo</Button>
            {suma('FALLIDO') > 0 && campana.estado !== 'CANCELADO' && (
              <Button size="sm" variant="secondary" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => reintentarMut.mutate(campana.id)} loading={reintentarMut.isPending}>Reintentar fallidos</Button>
            )}
            {enviando ? (
              <Button size="sm" variant="danger" leftIcon={<Ban className="h-4 w-4" />} onClick={() => setDialogo('cancelar')}>Cancelar lo que falta</Button>
            ) : (
              <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => setDialogo('eliminar')}><span className="text-red-600">Eliminar</span></Button>
            )}
          </div>
        </div>

        <div className={`mt-5 grid gap-3 ${canales.length > 1 ? 'md:grid-cols-2' : ''}`}>
          {canales.map((canal) => <AvanceCanal key={canal} canal={canal} e={porCanal(canal)} />)}
        </div>
        {enviando && <p className="mt-3 text-xs text-text-secondary">Los mensajes salen de a uno, espaciados, y con un máximo por día. Si quedan para mañana, continúan solos.</p>}
      </Card>

      <FilterTabs tabs={tabs} activeTab={filtro} onChange={(v) => { setFiltro(v); setPage(1); }} />
      <Table columns={columnas} data={data?.data || []} isLoading={isLoading} emptyMessage="No hay envíos en esta categoría" />
      {data?.pagination && <Pagination pagination={data.pagination} onPageChange={setPage} onLimitChange={setLimit} />}

      <VistaPreviaCampana isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} datos={contenido} />

      <ConfirmDialog
        isOpen={dialogo === 'eliminar'}
        title="Eliminar campaña"
        message={mensajeEliminarCampana(campana)}
        onConfirm={() => { setDialogo(null); eliminarMut.mutate(campana.id, { onSuccess: () => navigate('/campanas', { replace: true }) }); }}
        onCancel={() => setDialogo(null)}
        loading={eliminarMut.isPending}
      />
      <ConfirmDialog
        isOpen={dialogo === 'cancelar'}
        title="Cancelar el envío"
        message={`Los ${suma('PENDIENTE')} mensajes que aún no salieron no se enviarán. Los que ya se enviaron no se pueden deshacer.`}
        onConfirm={() => { cancelarMut.mutate(campana.id); setDialogo(null); }}
        onCancel={() => setDialogo(null)}
        loading={cancelarMut.isPending}
      />
    </div>
  );
}
