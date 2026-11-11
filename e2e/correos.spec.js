import { test, expect } from '@playwright/test';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { crearAlumnoCompleto, eliminarAlumno } from './api-helpers.js';

// Módulo "Correos": redactar, probar, previsualizar y enviar. El backend de pruebas corre con MAIL_TRANSPORT=json
// (ver playwright.config.js): arma los correos pero no manda nada de verdad.
const API_URL = 'http://localhost:3000/api';

const alumnosCreados = [];
const borradoresCreados = [];

// El token de baja se firma con JWT_SECRET del backend: el test lo calcula igual que el servidor.
function tokenBaja(idAlumno) {
  const env = fs.readFileSync(path.resolve(process.cwd(), '../Backend/.env'), 'utf8');
  const secreto = env.match(/^JWT_SECRET=(.*)$/m)[1].trim();
  const firma = crypto.createHmac('sha256', `baja:${secreto}`).update(String(idAlumno)).digest('hex').slice(0, 24);
  return `${idAlumno}.${firma}`;
}

test.beforeAll(async ({ request }) => {
  const estado = (await (await request.get(`${API_URL}/correos/estado`)).json()).data;
  test.skip(!estado.configurado, 'El backend no está en modo de correo de prueba (MAIL_TRANSPORT=json).');
});

test.afterAll(async ({ request }) => {
  for (const id of alumnosCreados) await eliminarAlumno(request, id);
  for (const id of borradoresCreados) await request.delete(`${API_URL}/correos/${id}`);
});

test('se redacta un correo, se previsualiza, se prueba y se envía a estudiantes elegidos', async ({ page, request }) => {
  const sufijo = Date.now();
  const con = await crearAlumnoCompleto(request, { nombre: `Correo Destino ${sufijo}`, alias: 'Camila' });
  const sin = await crearAlumnoCompleto(request, { nombre: `Correo SinMail ${sufijo}`, email: '' });
  alumnosCreados.push(con.id, sin.id);

  await page.goto('/correos');
  await page.getByTestId('nuevo-correo').click();
  await expect(page).toHaveURL(/\/correos\/nuevo$/);

  await page.getByTestId('correo-asunto').fill(`Clase abierta ${sufijo}`);
  const editor = page.getByTestId('editor-mensaje');
  await editor.click();
  await page.keyboard.type('Hola ');
  await page.getByRole('button', { name: 'Insertar nombre' }).click();
  await page.keyboard.type(', te invitamos a nuestra clase abierta.');

  // Negrita desde la barra
  await page.keyboard.press('Control+A');
  await page.getByRole('button', { name: 'Negrita' }).click();
  await expect(editor.locator('strong')).toContainText('te invitamos');

  // Destinatarios: elegir a mano
  await page.getByText('Elegir a mano').click();
  await expect(page.getByTestId('resumen-destinatarios')).toContainText('Marca al menos un estudiante');
  await page.getByLabel('Buscar estudiante').fill(String(sufijo));
  const lista = page.getByTestId('lista-estudiantes');
  await expect(lista.getByText(`Correo SinMail ${sufijo}`)).toBeVisible();
  await expect(lista.getByText('Sin correo registrado')).toBeVisible();
  await lista.getByRole('checkbox').first().check(); // el único con correo (los sin correo están deshabilitados)
  await expect(page.getByTestId('total-recibiran')).toHaveText('1');

  // Vista previa: con el nombre de ejemplo y el pie de baja
  await page.getByTestId('correo-vista-previa').click();
  const dialogo = page.getByRole('dialog', { name: 'Vista previa del correo' });
  await expect(dialogo).toBeVisible();
  const marco = dialogo.frameLocator('iframe');
  await expect(marco.locator('strong')).toContainText('te invitamos a nuestra clase abierta');
  await expect(marco.getByText('No quiero recibir más correos')).toBeVisible();
  await expect(marco.locator('body')).toContainText('Hola María');
  await dialogo.getByRole('button', { name: 'Cerrar vista previa' }).click();

  // Prueba
  await page.getByTestId('correo-prueba-email').fill('prueba@e2e.test');
  await page.getByTestId('correo-enviar-prueba').click();
  await expect(page.getByText(/Prueba enviada a prueba@e2e.test/)).toBeVisible();

  // Enviar (con confirmación)
  await page.getByTestId('correo-enviar').click();
  await expect(page.getByRole('heading', { name: '¿Enviar este correo?' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).click();

  await expect(page).toHaveURL(/\/correos\/\d+$/);
  borradoresCreados.push(Number(page.url().split('/').pop())); // si el envío no llegó a empezar sigue siendo borrador y se limpia
  await expect(page.getByTestId('detalle-asunto')).toHaveText(`Clase abierta ${sufijo}`);
  // La cola arranca sola y el detalle se refresca: 1 enviado, el otro (sin correo) ni siquiera entra a la lista
  await expect(page.getByTestId('cifra-enviados')).toHaveText('1', { timeout: 20_000 });
  await expect(page.getByTestId('cifra-fallidos')).toHaveText('0');
  await expect(page.getByRole('cell', { name: `Correo Destino ${sufijo}` })).toBeVisible();

  // Aparece en el historial como enviado
  await page.goto('/correos');
  const fila = page.getByTestId('lista-correos').getByRole('listitem').filter({ hasText: `Clase abierta ${sufijo}` });
  await expect(fila).toContainText('Enviado');

  // Un correo enviado también se puede eliminar (avisa que es definitivo)
  await fila.getByRole('button', { name: /Eliminar correo/ }).click();
  await expect(page.getByText('Lo que ya llegó a las bandejas de los estudiantes no se puede recuperar', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Correo eliminado').first()).toBeVisible();
  await expect(page.getByTestId('lista-correos').getByText(`Clase abierta ${sufijo}`)).toHaveCount(0);
});

test('un correo enviado se elimina desde su detalle y vuelve a la lista', async ({ page, request }) => {
  const sufijo = Date.now();
  const alumno = await crearAlumnoCompleto(request, { nombre: `Correo Detalle ${sufijo}` });
  alumnosCreados.push(alumno.id);
  const creado = await request.post(`${API_URL}/correos`, { data: { asunto: `Detalle E2E ${sufijo}`, cuerpo_html: '<p>Hola {nombre}</p>', destinatarios: 'SELECCION' } });
  const id = (await creado.json()).data.id;
  const enviado = await request.post(`${API_URL}/correos/${id}/enviar`, { data: { destinatarios: 'SELECCION', ids: [alumno.id] } });
  expect(enviado.status()).toBe(200);

  await page.goto(`/correos/${id}`);
  await expect(page.getByTestId('cifra-enviados')).toHaveText('1', { timeout: 20_000 });
  await page.getByTestId('detalle-eliminar').click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page).toHaveURL(/\/correos$/);
  await expect(page.getByTestId('lista-correos').getByText(`Detalle E2E ${sufijo}`)).toHaveCount(0);
  expect((await request.get(`${API_URL}/correos/${id}`)).status()).toBe(404);
});

test('quien se da de baja desde el enlace del correo ya no recibe y queda omitido', async ({ page, request }) => {
  const sufijo = Date.now();
  const alumno = await crearAlumnoCompleto(request, { nombre: `Correo Baja ${sufijo}` });
  alumnosCreados.push(alumno.id);

  const token = tokenBaja(alumno.id);
  expect((await (await request.get(`${API_URL}/publico/baja/${token}`)).json()).data.yaDeBaja).toBe(false);
  const baja = await request.post(`${API_URL}/publico/baja/${token}`);
  expect(baja.status()).toBe(200);
  expect((await (await request.get(`${API_URL}/publico/baja/${token}`)).json()).data.yaDeBaja).toBe(true);
  expect((await (await request.get(`${API_URL}/alumnos/${alumno.id}`)).json()).data.acepta_correos).toBe(false);

  // Un token adulterado no sirve
  const falso = await request.post(`${API_URL}/publico/baja/${alumno.id + 1}.${'a'.repeat(24)}`);
  expect(falso.status()).toBe(404);

  // En la selección ya figura como "pidió no recibir correos"
  const cuenta = await request.post(`${API_URL}/correos/destinatarios`, { data: { destinatarios: 'SELECCION', ids: [alumno.id] } });
  expect((await cuenta.json()).data).toMatchObject({ recibiran: 0, bajas: 1 });

  // Y se puede volver a activar desde la ficha del estudiante
  await page.goto(`/alumnos/${alumno.id}/editar`);
  await page.getByRole('button', { name: 'Recibe', exact: true }).click();
  const guardado = page.waitForResponse((r) => r.url().endsWith(`/alumnos/${alumno.id}`) && r.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  expect((await guardado).status()).toBe(200);
  expect((await (await request.get(`${API_URL}/alumnos/${alumno.id}`)).json()).data.acepta_correos).toBe(true);
});

test('un borrador se guarda, se retoma y se elimina', async ({ page }) => {
  const asunto = `Borrador E2E ${Date.now()}`;
  await page.goto('/correos/nuevo');
  await page.getByTestId('correo-asunto').fill(asunto);
  await page.getByTestId('editor-mensaje').click();
  await page.keyboard.type('Texto del borrador');
  await page.getByTestId('correo-guardar').click();
  await expect(page.getByText('Borrador guardado').first()).toBeVisible();

  await page.goto('/correos');
  const fila = page.getByTestId('lista-correos').getByRole('listitem').filter({ hasText: asunto });
  await expect(fila).toContainText('Borrador');
  await fila.getByRole('button', { name: asunto }).first().click();
  await expect(page.getByTestId('correo-asunto')).toHaveValue(asunto);
  await expect(page.getByTestId('editor-mensaje')).toContainText('Texto del borrador');

  await page.goto('/correos');
  await page.getByTestId('lista-correos').getByRole('listitem').filter({ hasText: asunto }).getByRole('button', { name: /Eliminar correo/ }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText(asunto)).toHaveCount(0);
});

test('un correo sin asunto ni mensaje no se puede enviar', async ({ page }) => {
  await page.goto('/correos/nuevo');
  await page.getByTestId('correo-enviar').click();
  await expect(page.getByText('Escribe un asunto')).toBeVisible();
});

test('el estilo simple saca el logo y el marco, y se conserva al guardar', async ({ page }) => {
  const asunto = `Estilo simple E2E ${Date.now()}`;
  await page.goto('/correos/nuevo');
  await page.getByTestId('correo-asunto').fill(asunto);
  await page.getByTestId('editor-mensaje').click();
  await page.keyboard.type('Hola {nombre}, te recordamos tu clase de mañana.');

  // De la marca (por defecto): con logo
  await page.getByTestId('correo-vista-previa').click();
  const dialogo = page.getByRole('dialog', { name: 'Vista previa del correo' });
  await expect(dialogo.frameLocator('iframe').locator('img[alt="English Rose Academy"]')).toHaveCount(1);
  await dialogo.getByRole('button', { name: 'Cerrar vista previa' }).click();

  // Simple: sin logo, con el texto y el enlace de baja
  await page.getByTestId('estilo-simple').check();
  await page.getByTestId('correo-vista-previa').click();
  const marco = page.getByRole('dialog', { name: 'Vista previa del correo' }).frameLocator('iframe');
  await expect(marco.locator('body')).toContainText('Hola María, te recordamos tu clase de mañana.');
  await expect(marco.getByText('avísanos aquí')).toBeVisible();
  await expect(marco.locator('img[alt="English Rose Academy"]')).toHaveCount(0);
  await page.getByRole('dialog', { name: 'Vista previa del correo' }).getByRole('button', { name: 'Cerrar vista previa' }).click();

  // Guardar, salir y volver: el estilo se recuerda
  await page.getByTestId('correo-guardar').click();
  await expect(page.getByText('Borrador guardado').first()).toBeVisible();
  await page.goto('/correos');
  await page.getByTestId('lista-correos').getByRole('listitem').filter({ hasText: asunto }).getByRole('button', { name: asunto }).first().click();
  await expect(page.getByTestId('estilo-simple')).toBeChecked();

  // Limpieza: se elimina el borrador
  await page.goto('/correos');
  await page.getByTestId('lista-correos').getByRole('listitem').filter({ hasText: asunto }).getByRole('button', { name: /Eliminar correo/ }).click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText(asunto)).toHaveCount(0);
});
