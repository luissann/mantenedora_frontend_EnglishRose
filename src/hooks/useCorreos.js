import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getCorreos, getEstadoCorreos, getEstudiantesCorreo, getCorreo, crearCorreo, actualizarCorreo, eliminarCorreo,
  contarDestinatarios, enviarPruebaCorreo, enviarCorreo, cancelarCorreo, reintentarCorreo, getEnviosCorreo,
} from '../api/correos';

const mensajeError = (error, porDefecto) => error.response?.data?.message || porDefecto;

export function useCorreos(filters = {}) {
  return useQuery({
    queryKey: ['correos', filters],
    queryFn: () => getCorreos(filters),
    // Mientras algo se está enviando, el listado se mantiene al día solo.
    refetchInterval: (query) => ((query.state.data?.data || []).some((c) => c.estado === 'ENVIANDO') ? 5000 : false),
  });
}

// Si el servidor puede mandar correos y cuántos lleva hoy (tope diario).
export function useEstadoCorreos() {
  return useQuery({ queryKey: ['correos-estado'], queryFn: getEstadoCorreos, refetchInterval: 60_000 });
}

export function useEstudiantesCorreo(enabled = true) {
  return useQuery({ queryKey: ['correos-estudiantes'], queryFn: getEstudiantesCorreo, enabled });
}

export function useCorreo(id) {
  return useQuery({
    queryKey: ['correo', id],
    queryFn: () => getCorreo(id),
    enabled: !!id,
    refetchInterval: (query) => (query.state.data?.data?.estado === 'ENVIANDO' ? 4000 : false),
  });
}

export function useEnviosCorreo(id, params = {}, enviando = false) {
  return useQuery({
    queryKey: ['correo-envios', id, params],
    queryFn: () => getEnviosCorreo(id, params),
    enabled: !!id,
    refetchInterval: enviando ? 4000 : false,
  });
}

export function useContarDestinatarios(destinatarios, ids, enabled = true) {
  return useQuery({
    queryKey: ['correos-conteo', destinatarios, destinatarios === 'SELECCION' ? ids : null],
    queryFn: () => contarDestinatarios({ destinatarios, ...(destinatarios === 'SELECCION' ? { ids } : {}) }),
    enabled,
    placeholderData: (anterior) => anterior,
  });
}

function useInvalidarCorreos() {
  const queryClient = useQueryClient();
  return (id) => {
    queryClient.invalidateQueries({ queryKey: ['correos'] });
    queryClient.invalidateQueries({ queryKey: ['correos-estado'] });
    if (id) {
      queryClient.invalidateQueries({ queryKey: ['correo', String(id)] });
      queryClient.invalidateQueries({ queryKey: ['correo-envios', String(id)] });
    }
  };
}

export function useCrearCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: crearCorreo,
    onSuccess: () => invalidar(),
    onError: (e) => toast.error(mensajeError(e, 'No se pudo guardar el borrador')),
  });
}

export function useActualizarCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: ({ id, ...payload }) => actualizarCorreo(id, payload),
    onSuccess: (_r, { id }) => invalidar(id),
    onError: (e) => toast.error(mensajeError(e, 'No se pudo guardar el borrador')),
  });
}

export function useEliminarCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: eliminarCorreo,
    onSuccess: () => { invalidar(); toast.success('Borrador eliminado'); },
    onError: (e) => toast.error(mensajeError(e, 'No se pudo eliminar el borrador')),
  });
}

export function useEnviarPrueba() {
  return useMutation({
    mutationFn: ({ id, para }) => enviarPruebaCorreo(id, para),
    onSuccess: (resp) => toast.success(resp.message || 'Prueba enviada'),
    onError: (e) => toast.error(mensajeError(e, 'No se pudo enviar la prueba')),
  });
}

export function useEnviarCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: ({ id, ...payload }) => enviarCorreo(id, payload),
    onSuccess: (resp, { id }) => { invalidar(id); toast.success(resp.message || 'Envío iniciado'); },
    onError: (e) => toast.error(mensajeError(e, 'No se pudo iniciar el envío')),
  });
}

export function useCancelarCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: cancelarCorreo,
    onSuccess: (_r, id) => { invalidar(id); toast.success('Envío cancelado'); },
    onError: (e) => toast.error(mensajeError(e, 'No se pudo cancelar el envío')),
  });
}

export function useReintentarCorreo() {
  const invalidar = useInvalidarCorreos();
  return useMutation({
    mutationFn: reintentarCorreo,
    onSuccess: (resp, id) => { invalidar(id); toast.success(resp.message || 'Reintentando'); },
    onError: (e) => toast.error(mensajeError(e, 'No se pudo reintentar')),
  });
}
