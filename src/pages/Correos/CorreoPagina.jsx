import { useParams } from 'react-router-dom';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/shared/EmptyState';
import { useCorreo } from '../../hooks/useCorreos';
import CorreoEditor from './CorreoEditor';
import CorreoDetalle from './CorreoDetalle';

/** /correos/:id — un borrador se edita; un correo ya enviado muestra su detalle. */
export default function CorreoPagina() {
  const { id } = useParams();
  const { data, isLoading, isError } = useCorreo(id);
  const correo = data?.data;

  if (isLoading) return <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>;
  if (isError || !correo) return <EmptyState title="No encontramos este correo" subtitle="Puede que se haya eliminado." />;
  return correo.estado === 'BORRADOR' ? <CorreoEditor key={correo.id} correo={correo} /> : <CorreoDetalle correo={correo} />;
}
