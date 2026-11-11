import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Ban, Copy, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/shared/PageHeader';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Pagination } from '../../components/ui/Pagination';
import { Table } from '../../components/ui/Table';
import { EstadoCorreo, EstadoEnvio, DESTINATARIOS_LABEL, mensajeEliminar } from '../../components/correos/EstadoCorreo';
import { VistaPreviaCorreo } from '../../components/correos/VistaPreviaCorreo';
import { formatDateTime } from '../../utils/formatters';
import {
  useEnviosCorreo, useCancelarCorreo, useReintentarCorreo, useCrearCorreo, useEliminarCorreo,
} from '../../hooks/useCorreos';

const Cifra = ({ valor, etiqueta, color = 'text-text-primary', testid }) => (
  <div className="rounded-2xl bg-[#FBF7F2] px-4 py-3">
    <p className={`text-2xl font-semibold ${color}`} data-testid={testid}>{valor}</p>
    <p className="text-xs uppercase tracking-[0.12em] text-text-secondary">{etiqueta}</p>
  </div>
);

/** Correo ya enviado (o en proceso): avance, resultado por estudiante y acciones. */
export default function CorreoDetalle({ correo }) {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [cancelar, setCancelar] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const [eliminar, setEliminar] = useState(false);

  const enviando = correo.estado === 'ENVIANDO';
  const e = correo.envios || { total: 0, PENDIENTE: 0, ENVIANDO: 0, ENVIADO: 0, FALLIDO: 0, OMITIDO: 0 };
  const { data, isLoading } = useEnviosCorreo(correo.id, { estado: filtro || undefined, page, limit }, enviando);
  const cancelarMut = useCancelarCorreo();
  const reintentarMut = useReintentarCorreo();
  const duplicarMut = useCrearCorreo();
  const eliminarMut = useEliminarCorreo();

  const aEnviar = e.total - e.OMITIDO;                  // los que de verdad debían recibirlo
  const hechos = e.ENVIADO + e.FALLIDO;
  const avance = aEnviar > 0 ? Math.round((hechos / aEnviar) * 100) : 100;
  const enCola = e.PENDIENTE + e.ENVIANDO;

  const duplicar = async () => {
    const resp = await duplicarMut.mutateAsync({ asunto: correo.asunto, cuerpo_html: correo.cuerpo_html, destinatarios: correo.destinatarios, estilo: correo.estilo });
    navigate(`/correos/${resp.data.id}`);
  };

  const tabs = [
    { value: '', label: `Todos (${e.total})` },
    { value: 'ENVIADO', label: `Enviados (${e.ENVIADO})` },
    { value: 'PENDIENTE', label: `En cola (${e.PENDIENTE})` },
    { value: 'FALLIDO', label: `Fallidos (${e.FALLIDO})` },
    { value: 'OMITIDO', label: `Omitidos (${e.OMITIDO})` },
  ];

  const columnas = [
    { key: 'nombre', label: 'Estudiante', render: (r) => <span className="font-medium">{r.nombre}</span> },
    { key: 'email', label: 'Correo', render: (r) => <span className="break-all text-text-secondary">{r.email || '—'}</span> },
    { key: 'estado', label: 'Estado', render: (r) => <EstadoEnvio estado={r.estado} /> },
    { key: 'motivo', label: 'Detalle', render: (r) => <span className="text-text-secondary">{r.motivo || (r.enviado_en ? formatDateTime(r.enviado_en) : '')}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/correos')} className="mb-3 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-rose">
          <ArrowLeft className="h-4 w-4" /> Volver a Correos
        </button>
        <PageHeader title="Detalle del envío" />
      </div>

      <Card watermark={false}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="break-words text-xl font-semibold text-text-primary" data-testid="detalle-asunto">{correo.asunto}</h2>
              <EstadoCorreo estado={correo.estado} />
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              {DESTINATARIOS_LABEL[correo.destinatarios]} · estilo {correo.estilo === 'SIMPLE' ? 'simple' : 'de la marca'} · iniciado {formatDateTime(correo.iniciado_en)}
              {correo.finalizado_en && ` · terminó ${formatDateTime(correo.finalizado_en)}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" leftIcon={<Eye className="h-4 w-4" />} onClick={() => setVistaPrevia(true)}>Ver correo</Button>
            <Button size="sm" variant="secondary" leftIcon={<Copy className="h-4 w-4" />} onClick={duplicar} loading={duplicarMut.isPending}>Duplicar</Button>
            {e.FALLIDO > 0 && correo.estado !== 'CANCELADO' && (
              <Button size="sm" variant="secondary" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => reintentarMut.mutate(correo.id)} loading={reintentarMut.isPending} data-testid="detalle-reintentar">Reintentar fallidos</Button>
            )}
            {enviando ? (
              <Button size="sm" variant="danger" leftIcon={<Ban className="h-4 w-4" />} onClick={() => setCancelar(true)} data-testid="detalle-cancelar">Cancelar lo que falta</Button>
            ) : (
              <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-4 w-4 text-red-600" />} onClick={() => setEliminar(true)} data-testid="detalle-eliminar"><span className="text-red-600">Eliminar</span></Button>
            )}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm text-text-secondary">
            <span>{enviando ? `Enviando… ${enCola} en cola` : correo.estado === 'COMPLETADO' ? 'Envío terminado' : 'Envío cancelado'}</span>
            <span>{hechos} de {aEnviar}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-rose-light" role="progressbar" aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-rose transition-all" style={{ width: `${avance}%` }} />
          </div>
          {enviando && <p className="mt-2 text-xs text-text-secondary">Los correos salen de a uno, espaciados, y con un máximo por día. Si quedan para mañana, continúan solos.</p>}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Cifra valor={e.ENVIADO} etiqueta="Enviados" color="text-green-700" testid="cifra-enviados" />
          <Cifra valor={enCola} etiqueta="En cola" testid="cifra-cola" />
          <Cifra valor={e.FALLIDO} etiqueta="Fallidos" color={e.FALLIDO ? 'text-red-600' : 'text-text-primary'} testid="cifra-fallidos" />
          <Cifra valor={e.OMITIDO} etiqueta="Omitidos" testid="cifra-omitidos" />
        </div>
      </Card>

      <FilterTabs tabs={tabs} activeTab={filtro} onChange={(v) => { setFiltro(v); setPage(1); }} />
      <Table columns={columnas} data={data?.data || []} isLoading={isLoading} emptyMessage="No hay estudiantes en esta categoría" />
      {data?.pagination && <Pagination pagination={data.pagination} onPageChange={setPage} onLimitChange={setLimit} />}

      <VistaPreviaCorreo isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} asunto={correo.asunto} cuerpoHtml={correo.cuerpo_html} estilo={correo.estilo} />

      <ConfirmDialog
        isOpen={eliminar}
        title="Eliminar correo"
        message={mensajeEliminar(correo)}
        onConfirm={() => { setEliminar(false); eliminarMut.mutate(correo.id, { onSuccess: () => navigate('/correos', { replace: true }) }); }}
        onCancel={() => setEliminar(false)}
        loading={eliminarMut.isPending}
      />

      <ConfirmDialog
        isOpen={cancelar}
        title="Cancelar el envío"
        message={`Los ${e.PENDIENTE} correos que aún no salieron no se enviarán. Los que ya se enviaron no se pueden deshacer.`}
        onConfirm={() => { cancelarMut.mutate(correo.id); setCancelar(false); }}
        onCancel={() => setCancelar(false)}
        loading={cancelarMut.isPending}
      />
    </div>
  );
}
