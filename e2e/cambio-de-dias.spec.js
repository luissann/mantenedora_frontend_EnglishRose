import { test, expect } from '@playwright/test';
import { crearAlumnoCompleto, eliminarAlumno } from './api-helpers.js';
import { planificarHorarios } from '../src/utils/planHorarios.js';

// Cambiar los días de las clases de un estudiante (ej. Lunes + Miércoles → Miércoles + Domingo).
// Antes el formulario guardaba fila por fila y la fila 1 (Lunes → Miércoles) chocaba con la fila 2, que todavía era
// Miércoles: el backend respondía 409 y no se podía guardar sin darle un rodeo (ponerle otro día primero).
const API_URL = 'http://localhost:3000/api';
const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO', 'ROTATIVO'];

// Aplica los pasos sobre un "backend" simulado que, como el real, no admite dos horarios el mismo día.
function aplicar(pasos, originales) {
  const dias = new Map(originales.map((h) => [Number(h.id), h.dia_semana]));
  let siguienteId = 1000;
  for (const paso of pasos) {
    if (paso.accion === 'eliminar') dias.delete(paso.id);
    else {
      const destino = paso.accion === 'mover' ? paso.dia_semana : paso.horario.dia_semana;
      const choque = [...dias.entries()].find(([id, dia]) => dia === destino && id !== paso.id);
      if (choque) throw new Error(`conflicto: ${paso.accion} a ${destino} choca con el horario ${choque[0]}`);
      if (paso.accion === 'crear') dias.set(siguienteId++, destino);
      else dias.set(paso.id, destino);
    }
  }
  return [...dias.values()].sort();
}

test.describe('planificarHorarios (lógica sin pantalla)', () => {
  test('el caso de Sofi: Lunes + Miércoles → Miércoles + Domingo (primero se mueve el que libera el día)', () => {
    const originales = [{ id: 52, dia_semana: 'LUNES' }, { id: 53, dia_semana: 'MIERCOLES' }];
    const formulario = [{ id: 52, dia_semana: 'MIERCOLES' }, { id: 53, dia_semana: 'DOMINGO' }];
    const pasos = planificarHorarios(originales, formulario);
    expect(pasos.map((p) => `${p.accion}:${p.id}`)).toEqual(['actualizar:53', 'actualizar:52']);
    expect(aplicar(pasos, originales)).toEqual(['DOMINGO', 'MIERCOLES']);
  });

  test('un intercambio (Lunes ↔ Martes) estaciona uno en un día libre', () => {
    const originales = [{ id: 1, dia_semana: 'LUNES' }, { id: 2, dia_semana: 'MARTES' }];
    const formulario = [{ id: 1, dia_semana: 'MARTES' }, { id: 2, dia_semana: 'LUNES' }];
    const pasos = planificarHorarios(originales, formulario);
    expect(pasos.some((p) => p.accion === 'mover')).toBe(true);
    expect(aplicar(pasos, originales)).toEqual(['LUNES', 'MARTES']);
  });

  test('un horario nuevo puede ocupar el día que dejó otro, y uno quitado libera su día', () => {
    const originales = [{ id: 1, dia_semana: 'LUNES' }, { id: 2, dia_semana: 'MARTES' }];
    const pasos = planificarHorarios(originales, [{ id: 1, dia_semana: 'MARTES' }, { id: 2, dia_semana: 'JUEVES' }, { dia_semana: 'LUNES' }]);
    expect(pasos.at(-1).accion).toBe('crear'); // los nuevos van al final
    expect(aplicar(pasos, originales)).toEqual(['JUEVES', 'LUNES', 'MARTES'].sort());

    const pasos2 = planificarHorarios(originales, [{ id: 2, dia_semana: 'LUNES' }]);
    expect(pasos2[0]).toEqual({ accion: 'eliminar', id: 1 });
    expect(aplicar(pasos2, originales)).toEqual(['LUNES']);
  });

  test('sin cambio de día solo actualiza (hora, detalle...) y no estaciona nada', () => {
    const originales = [{ id: 1, dia_semana: 'LUNES' }, { id: 2, dia_semana: 'MARTES' }];
    const pasos = planificarHorarios(originales, [{ id: 1, dia_semana: 'LUNES' }, { id: 2, dia_semana: 'MARTES' }]);
    expect(pasos.map((p) => p.accion)).toEqual(['actualizar', 'actualizar']);
  });

  test('recorrido aleatorio: con cualquier reasignación de días nunca hay dos horarios el mismo día', () => {
    let semilla = 12345;
    const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
    const barajar = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

    for (let vuelta = 0; vuelta < 400; vuelta++) {
      const n = 1 + Math.floor(azar() * 7); // hasta 7 horarios por programa
      const diasIniciales = barajar(DIAS).slice(0, n);
      const diasFinales = barajar(DIAS).slice(0, n);
      const originales = diasIniciales.map((dia, i) => ({ id: i + 1, dia_semana: dia }));
      const formulario = diasFinales.map((dia, i) => ({ id: i + 1, dia_semana: dia }));
      const pasos = planificarHorarios(originales, formulario);
      expect(aplicar(pasos, originales)).toEqual([...diasFinales].sort());
    }
  });
});

const creados = [];
test.afterAll(async ({ request }) => {
  for (const id of creados) await eliminarAlumno(request, id);
});

async function programaActivoId(request) {
  const r = await request.get(`${API_URL}/programas?activo=true&limit=1`);
  return (await r.json()).data?.[0]?.id;
}
async function horariosDe(request, id) {
  return ((await (await request.get(`${API_URL}/horarios/alumno/${id}`)).json()).data || []).sort((a, b) => a.id - b.id);
}

test('desde el formulario: Lunes + Miércoles → Miércoles + Domingo se guarda de una vez', async ({ page, request }) => {
  const idPrograma = await programaActivoId(request);
  const alumno = await crearAlumnoCompleto(request, {
    nombre: `E2E CambioDias ${Date.now()}`,
    programas: [{ id_programa: idPrograma, frecuencia: 2, horarios: [
      { dia_semana: 'LUNES', hora_inicio: '16:45', hora_fin: '17:45' },
      { dia_semana: 'MIERCOLES', hora_inicio: '19:45', hora_fin: '20:45' },
    ] }],
  });
  creados.push(alumno.id);

  await page.goto(`/alumnos/${alumno.id}/editar`);
  const selectores = page.locator('table select');
  await selectores.nth(0).selectOption('MIERCOLES'); // la fila 1 pasa a Miércoles mientras la fila 2 todavía lo es
  await selectores.nth(1).selectOption('DOMINGO');

  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  await expect(page.getByText('Estudiante actualizado exitosamente')).toBeVisible();

  const horarios = await horariosDe(request, alumno.id);
  expect(horarios.map((h) => h.dia_semana).sort()).toEqual(['DOMINGO', 'MIERCOLES']);
});

test('desde el formulario: intercambiar dos días (Lunes ↔ Martes) también se guarda', async ({ page, request }) => {
  const idPrograma = await programaActivoId(request);
  const alumno = await crearAlumnoCompleto(request, {
    nombre: `E2E Intercambio ${Date.now()}`,
    programas: [{ id_programa: idPrograma, frecuencia: 2, horarios: [
      { dia_semana: 'LUNES', hora_inicio: '09:00', hora_fin: '10:00' },
      { dia_semana: 'MARTES', hora_inicio: '15:00', hora_fin: '16:00' },
    ] }],
  });
  creados.push(alumno.id);
  const antes = await horariosDe(request, alumno.id);

  await page.goto(`/alumnos/${alumno.id}/editar`);
  const selectores = page.locator('table select');
  await selectores.nth(0).selectOption('MARTES');
  await selectores.nth(1).selectOption('LUNES');
  await page.getByRole('button', { name: 'Guardar Cambios' }).click();
  await expect(page.getByText('Estudiante actualizado exitosamente')).toBeVisible();

  const despues = await horariosDe(request, alumno.id);
  const porId = (lista, id) => lista.find((h) => h.id === id);
  expect(porId(despues, antes[0].id).dia_semana).toBe('MARTES');
  expect(porId(despues, antes[1].id).dia_semana).toBe('LUNES');
  // y cada uno conserva su hora
  expect(porId(despues, antes[0].id).hora_inicio).toBe('09:00:00');
  expect(porId(despues, antes[1].id).hora_inicio).toBe('15:00:00');
});
