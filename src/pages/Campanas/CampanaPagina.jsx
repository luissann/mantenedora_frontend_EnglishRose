import { useParams } from 'react-router-dom';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/shared/EmptyState';
import { useCampana } from '../../hooks/useCampanas';
import CampanaEditor from './CampanaEditor';
import CampanaDetalle from './CampanaDetalle';
import CampanaProgramada from './CampanaProgramada';
import { seRepite } from '../../components/campanas/comunes';

/** /campanas/:id — un borrador se edita; una programada o repetida muestra su agenda; una enviada, su detalle. */
export default function CampanaPagina() {
  const { id } = useParams();
  const { data, isLoading, isError } = useCampana(id);
  const campana = data?.data;

  if (isLoading) return <div className="flex h-60 items-center justify-center"><Spinner size="lg" /></div>;
  if (isError || !campana) return <EmptyState title="No encontramos esta campaña" subtitle="Puede que se haya eliminado." />;
  if (campana.estado === 'BORRADOR') return <CampanaEditor key={campana.id} campana={campana} />;
  if (campana.estado === 'PROGRAMADA' || seRepite(campana)) return <CampanaProgramada campana={campana} />;
  return <CampanaDetalle key={campana.id} campana={campana} />;
}
