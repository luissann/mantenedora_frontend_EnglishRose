import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getCampanas, getEstadoCampanas, getEstudiantesCampana, getCampana, crearCampana, actualizarCampana, eliminarCampana,
  contarDestinatariosCampana, enviarPruebaCampana, enviarCampana, cancelarCampana, reintentarCampana, getEnviosCampana,
  programarCampana, desprogramarCampana,
} from '../api/campanas';

const mensajeError = (error, porDefecto) => error.response?.data?.errors?.[0]?.mensaje || error.response?.data?.message || porDefecto;

export function useCampanas(filters = {}) {
  return useQuery({
    queryKey: ['campanas', filters],
    queryFn: () => getCampanas(filters),
    refetchInterval: (query) => {
      const filas = query.state.data?.data || [];
      if (filas.some((c) => c.estado === 'ENVIANDO')) return 5000;
      return filas.some((c) => c.estado === 'PROGRAMADA') ? 30_000 : false;
    },
  });
}

export function useEstadoCampanas() {
  return useQuery({ queryKey: ['campanas-estado'], queryFn: getEstadoCampanas, refetchInterval: 30_000 });
}

export function useEstudiantesCampana(enabled = true) {
  return useQuery({ queryKey: ['campanas-estudiantes'], queryFn: getEstudiantesCampana, enabled });
}

export function useCampana(id) {
  return useQuery({
    queryKey: ['campana', id],
    queryFn: () => getCampana(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const estado = query.state.data?.data?.estado;
      if (estado === 'ENVIANDO') return 4000;
      return estado === 'PROGRAMADA' ? 30_000 : false;
    },
  });
}

export function useEnviosCampana(id, params = {}, enviando = false) {
  return useQuery({
    queryKey: ['campana-envios', id, params],
    queryFn: () => getEnviosCampana(id, params),
    enabled: !!id,
    refetchInterval: enviando ? 4000 : false,
  });
}

export function useContarCampana(destinatarios, ids, enabled = true) {
  return useQuery({
    queryKey: ['campanas-conteo', destinatarios, destinatarios === 'SELECCION' ? ids : null],
    queryFn: () => contarDestinatariosCampana({ destinatarios, ...(destinatarios === 'SELECCION' ? { ids } : {}) }),
    enabled,
    placeholderData: (anterior) => anterior,
  });
}

function useAccion(mutationFn, { exito, error, idDe }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (resp, variables) => {
      queryClient.invalidateQueries({ queryKey: ['campanas'] });
      queryClient.invalidateQueries({ queryKey: ['campanas-estado'] });
      const id = idDe?.(variables);
      if (id) {
        queryClient.invalidateQueries({ queryKey: ['campana', String(id)] });
        queryClient.invalidateQueries({ queryKey: ['campana-envios'] });
      }
      if (exito) toast.success(typeof exito === 'function' ? exito(resp) : exito);
    },
    onError: (e) => toast.error(mensajeError(e, error)),
  });
}

export const useCrearCampana = () => useAccion(crearCampana, { error: 'No se pudo guardar el borrador' });
export const useActualizarCampana = () => useAccion(({ id, ...payload }) => actualizarCampana(id, payload), { error: 'No se pudo guardar el borrador', idDe: (v) => v.id });
export const useEliminarCampana = () => useAccion(eliminarCampana, { exito: 'Campaña eliminada', error: 'No se pudo eliminar la campaña' });
export const useEnviarPruebaCampana = () => useAccion(({ id, ...payload }) => enviarPruebaCampana(id, payload), { exito: (r) => r.message, error: 'No se pudo enviar la prueba' });
export const useEnviarCampana = () => useAccion(({ id, ...payload }) => enviarCampana(id, payload), { exito: (r) => r.message, error: 'No se pudo iniciar el envío', idDe: (v) => v.id });
export const useProgramarCampana = () => useAccion(({ id, ...payload }) => programarCampana(id, payload), { exito: (r) => r.message, error: 'No se pudo programar la campaña', idDe: (v) => v.id });
export const useDesprogramarCampana = () => useAccion(desprogramarCampana, { exito: (r) => r.message, error: 'No se pudo detener la programación', idDe: (v) => v });
export const useCancelarCampana = () => useAccion(cancelarCampana, { exito: 'Envío cancelado', error: 'No se pudo cancelar el envío', idDe: (v) => v });
export const useReintentarCampana = () => useAccion(reintentarCampana, { exito: (r) => r.message, error: 'No se pudo reintentar', idDe: (v) => v });
