import client from './client';

export async function getCorreos(params = {}) {
  const { data } = await client.get('/correos', { params });
  return data;
}

export async function getEstadoCorreos() {
  const { data } = await client.get('/correos/estado');
  return data;
}

export async function getEstudiantesCorreo() {
  const { data } = await client.get('/correos/estudiantes');
  return data;
}

export async function getCorreo(id) {
  const { data } = await client.get(`/correos/${id}`);
  return data;
}

export async function crearCorreo(payload) {
  const { data } = await client.post('/correos', payload);
  return data;
}

export async function actualizarCorreo(id, payload) {
  const { data } = await client.put(`/correos/${id}`, payload);
  return data;
}

export async function eliminarCorreo(id) {
  const { data } = await client.delete(`/correos/${id}`);
  return data;
}

export async function previsualizarCorreo(payload) {
  const { data } = await client.post('/correos/previsualizar', payload);
  return data;
}

export async function contarDestinatarios(payload) {
  const { data } = await client.post('/correos/destinatarios', payload);
  return data;
}

export async function subirImagenCorreo(archivo) {
  const form = new FormData();
  form.append('imagen', archivo);
  // Sin Content-Type fijo: el navegador agrega el boundary del multipart.
  const { data } = await client.post('/correos/imagenes', form, { headers: { 'Content-Type': undefined } });
  return data;
}

export async function enviarPruebaCorreo(id, para) {
  const { data } = await client.post(`/correos/${id}/prueba`, { para });
  return data;
}

export async function enviarCorreo(id, payload) {
  const { data } = await client.post(`/correos/${id}/enviar`, payload);
  return data;
}

export async function cancelarCorreo(id) {
  const { data } = await client.post(`/correos/${id}/cancelar`);
  return data;
}

export async function reintentarCorreo(id) {
  const { data } = await client.post(`/correos/${id}/reintentar`);
  return data;
}

export async function getEnviosCorreo(id, params = {}) {
  const { data } = await client.get(`/correos/${id}/envios`, { params });
  return data;
}
