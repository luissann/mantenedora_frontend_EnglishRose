import { useParams } from 'react-router-dom';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/shared/EmptyState';
import { useCampana } from '../../hooks/useCampanas';
import CampanaEditor from './CampanaEditor';
import CampanaDetalle from './CampanaDetalle';

/** /campanas/:id — un borrador se edita; una campaña ya enviada muestra su detalle. */
export default function CampanaPagina() {
  const { id } = useParams();
  const { data, isLoading, isError } = useCampana(id);
  const campana = data?.data;

  if (isLoading) return <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>;
  if (isError || !campana) return <EmptyState title="No encontramos esta campaña" subtitle="Puede que se haya eliminado." />;
  return campana.estado === 'BORRADOR' ? <CampanaEditor key={campana.id} campana={campana} /> : <CampanaDetalle campana={campana} />;
}
