import client from './client';

const datos = async (promesa) => (await promesa).data;

export const getCampanas = (params = {}) => datos(client.get('/campanas', { params }));
export const getEstadoCampanas = () => datos(client.get('/campanas/estado'));
export const getEstudiantesCampana = () => datos(client.get('/campanas/estudiantes'));
export const getCampana = (id) => datos(client.get(`/campanas/${id}`));
export const crearCampana = (payload) => datos(client.post('/campanas', payload));
export const actualizarCampana = (id, payload) => datos(client.put(`/campanas/${id}`, payload));
export const eliminarCampana = (id) => datos(client.delete(`/campanas/${id}`));
export const previsualizarCampana = (payload) => datos(client.post('/campanas/previsualizar', payload));
export const contarDestinatariosCampana = (payload) => datos(client.post('/campanas/destinatarios', payload));
export const enviarPruebaCampana = (id, payload) => datos(client.post(`/campanas/${id}/prueba`, payload));
export const enviarCampana = (id, payload) => datos(client.post(`/campanas/${id}/enviar`, payload));
export const programarCampana = (id, payload) => datos(client.post(`/campanas/${id}/programar`, payload));
export const desprogramarCampana = (id) => datos(client.post(`/campanas/${id}/desprogramar`));
export const cancelarCampana = (id) => datos(client.post(`/campanas/${id}/cancelar`));
export const reintentarCampana = (id) => datos(client.post(`/campanas/${id}/reintentar`));
export const getEnviosCampana = (id, params = {}) => datos(client.get(`/campanas/${id}/envios`, { params }));

export function subirImagenCampana(archivo) {
  const form = new FormData();
  form.append('imagen', archivo);
  // Sin Content-Type fijo: el navegador agrega el boundary del multipart.
  return datos(client.post('/campanas/imagenes', form, { headers: { 'Content-Type': undefined } }));
}
