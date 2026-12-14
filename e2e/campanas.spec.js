import { test, expect } from '@playwright/test';
import { crearAlumnoCompleto, eliminarAlumno } from './api-helpers.js';

// Módulo "Campañas". El backend de pruebas corre con correo en modo json y WhatsApp simulado: no sale nada de verdad.
const API_URL = 'http://localhost:3000/api';
// PNG de 1×1 para probar la subida de imagen.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const alumnos = [];
const campanas = [];

test.beforeAll(async ({ request }) => {
  const estado = (await (await request.get(`${API_URL}/campanas/estado`)).json()).data;
  test.skip(estado.whatsapp.modo !== 'simulado' || estado.correo.modo !== 'json', 'El backend no está en modo de prueba.');
});

test.afterAll(async ({ request }) => {
  for (const id of campanas) {
    await request.post(`${API_URL}/campanas/${id}/cancelar`);
    await request.delete(`${API_URL}/campanas/${id}`);
  }
  for (const id of alumnos) await eliminarAlumno(request, id);
});

test('una campaña sale por WhatsApp y correo, y muestra quién queda fuera de cada canal', async ({ page, request }) => {
  const sufijo = Date.now();
  const completo = await crearAlumnoCompleto(request, { nombre: `Campaña Completa ${sufijo}`, alias: 'Camila' });
  const sinMail = await crearAlumnoCompleto(request, { nombre: `Campaña SinMail ${sufijo}`, email: '' });
  alumnos.push(completo.id, sinMail.id);

  await page.goto('/campanas');
  await page.getByTestId('nueva-campana').click();
  await expect(page).toHaveURL(/\/campanas\/nueva$/);

  await page.getByTestId('campana-titulo').fill(`Clase abierta ${sufijo}`);
  await page.getByTestId('campana-imagen').setInputFiles({ name: 'afiche.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('img', { name: 'Imagen de la campaña' })).toBeVisible();
  await page.getByTestId('editor-mensaje').click();
  await page.keyboard.type('Hola {nombre}, te invitamos el sábado.');

  await page.getByText('Elegir a mano').click();
  await page.getByLabel('Buscar estudiante').fill(String(sufijo));
  await page.getByRole('button', { name: 'Marcar los que se ven' }).click();
  await expect(page.getByTestId('total-whatsapp')).toHaveText('2 estudiantes');
  await expect(page.getByTestId('total-correo')).toHaveText('1 estudiante');

  await page.getByTestId('campana-vista-previa').click();
  const dialogo = page.getByRole('dialog', { name: 'Vista previa de la campaña' });
  await expect(dialogo.getByTestId('vista-whatsapp')).toContainText('Hola María, te invitamos el sábado.');
  await expect(dialogo.frameLocator('iframe').locator('body')).toContainText('Hola María');
  await dialogo.getByRole('button', { name: 'Cerrar vista previa' }).click();

  await page.getByTestId('campana-prueba-telefono').fill('+56 9 8765 4321');
  await page.getByTestId('campana-prueba-email').fill('prueba@e2e.test');
  await page.getByTestId('campana-probar').click();
  await expect(page.getByText(/Prueba enviada a/).first()).toBeVisible();

  await page.getByTestId('campana-enviar').click();
  await expect(page.getByText('2 por WhatsApp y 1 por correo', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).click();

  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  campanas.push(Number(page.url().split('/').pop()));
  await expect(page.getByTestId('avance-whatsapp')).toContainText('2 enviados', { timeout: 30_000 });
  await expect(page.getByTestId('avance-correo')).toContainText('1 enviados', { timeout: 30_000 });
  await expect(page.getByTestId('avance-correo')).toContainText('1 omitidos');
  await expect(page.getByRole('cell', { name: 'Sin correo registrado' })).toBeVisible();
});

test('se puede elegir solo WhatsApp y ajustar su texto; el borrador lo recuerda', async ({ page }) => {
  const titulo = `Solo WhatsApp ${Date.now()}`;
  await page.goto('/campanas/nueva');
  await page.getByTestId('campana-titulo').fill(titulo);
  await page.getByTestId('editor-mensaje').click();
  await page.keyboard.type('Mensaje largo de la campaña');
  await page.getByTestId('canal-correo').uncheck();
  await expect(page.getByTestId('campana-prueba-email')).toHaveCount(0);

  await page.getByTestId('ajustar-whatsapp').click();
  await expect(page.getByTestId('texto-whatsapp')).toHaveValue('Mensaje largo de la campaña');
  await page.getByTestId('texto-whatsapp').fill('Versión corta');
  await page.getByTestId('campana-guardar').click();
  await expect(page.getByText('Borrador guardado').first()).toBeVisible();
  await expect(page).toHaveURL(/\/campanas\/\d+$/);
  campanas.push(Number(page.url().split('/').pop()));

  await page.reload();
  await expect(page.getByTestId('texto-whatsapp')).toHaveValue('Versión corta');
  await expect(page.getByTestId('canal-correo')).not.toBeChecked();
  await expect(page.getByTestId('canal-whatsapp')).toBeChecked();
});

test('sin ningún canal marcado no se puede enviar', async ({ page }) => {
  await page.goto('/campanas/nueva');
  await page.getByTestId('campana-titulo').fill('Sin canal');
  await page.getByTestId('canal-whatsapp').uncheck();
  await page.getByTestId('canal-correo').uncheck();
  await page.getByTestId('campana-enviar').click();
  await expect(page.getByText('Marca al menos un canal: WhatsApp o correo')).toBeVisible();
});

test('se puede programar que se repita, detenerla para editar y sale sola cuando llega la hora', async ({ page, request }) => {
  test.setTimeout(240_000);
  const sufijo = Date.now();
  const alumno = await crearAlumnoCompleto(request, { nombre: `Campaña Agenda ${sufijo}` });
  alumnos.push(alumno.id);

  await page.goto('/campanas/nueva');
  await page.getByTestId('campana-titulo').fill(`Recordatorio ${sufijo}`);
  await page.getByTestId('editor-mensaje').click();
  await page.keyboard.type('Nos vemos en clases.');
  await page.getByText('Elegir a mano').click();
  await page.getByLabel('Buscar estudiante').fill(String(sufijo));
  await page.getByRole('button', { name: 'Marcar los que se ven' }).click();

  await page.getByTestId('modo-repetir').check();
  await page.getByTestId('cuando-fecha').fill('2099-05-04');
  await page.getByTestId('cuando-repeticion').selectOption('SEMANAL');
  await expect(page.getByTestId('cuando-resumen')).toContainText('cada semana');
  await page.getByTestId('campana-enviar').click();
  await page.getByRole('button', { name: 'Confirmar' }).click();

  await expect(page.getByTestId('proximo-envio')).toContainText('10:00');
  const id = Number(page.url().split('/').pop());
  campanas.push(id);

  await page.getByTestId('detener-programacion').click();
  await expect(page.getByTestId('cuando-fecha')).toHaveValue('2099-05-04');
  await expect(page.getByTestId('modo-repetir')).toBeChecked();

  // Programada para el minuto siguiente: la saca el cron, sin que nadie apriete nada.
  const enUnMinuto = new Date(Date.now() + 70_000);
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(enUnMinuto).map((p) => [p.type, p.value]));
  const programada = await request.post(`${API_URL}/campanas/${id}/programar`, {
    data: { destinatarios: 'SELECCION', ids: [alumno.id], fecha: `${partes.year}-${partes.month}-${partes.day}`, hora: `${partes.hour}:${partes.minute}`, repeticion: 'SEMANAL' },
  });
  expect(programada.ok()).toBeTruthy();

  await page.reload();
  await expect(page.getByText(/WhatsApp: 1 enviado\(s\) · Correo: 1 enviado\(s\)/)).toBeVisible({ timeout: 180_000 });
  await expect(page.getByTestId('proximo-envio')).toBeVisible();
  const detalle = (await (await request.get(`${API_URL}/campanas/${id}`)).json()).data;
  campanas.push(...detalle.envios_anteriores.map((e) => e.id));
});
