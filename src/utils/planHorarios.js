// Plan de cambios sobre los horarios de UN programa al guardar el formulario de un estudiante.
//
// El backend no permite dos horarios en el mismo día dentro de un programa, y el formulario guardaba
// los cambios fila por fila en el orden de la pantalla. Si Sofi pasaba un estudiante de Lunes + Miércoles
// a Miércoles + Domingo, la fila 1 (Lunes → Miércoles) chocaba con la fila 2, que todavía era Miércoles:
// el guardado fallaba con 409 y había que dar un rodeo (ponerle Jueves primero y volver a cambiarlo).
//
// Acá se decide un orden que nunca deja dos horarios en el mismo día:
//   1. eliminar los horarios que se quitaron,
//   2. actualizar los que no cambian de día,
//   3. mover los que cambian de día, cada uno cuando su día de destino ya está libre; si dos horarios se
//      intercambian los días (Lunes ↔ Martes) uno se "estaciona" un momento en un día libre,
//   4. crear los nuevos al final (ya con los días liberados).
// Función pura (sin red) para poder probarla sola.
import { DIAS_HORARIO } from './constants';

/**
 * @param {Array<{id:number|string, dia_semana:string}>} originales horarios que tenía el programa
 * @param {Array<{id?:number|string, dia_semana:string}>} formulario horarios que quedaron en el formulario
 * @returns {Array<{accion:'eliminar'|'actualizar'|'mover'|'crear', id?:number, horario?:object, dia_semana?:string}>}
 */
export function planificarHorarios(originales = [], formulario = []) {
  const pasos = [];
  const idsFormulario = new Set(formulario.filter((h) => h.id).map((h) => Number(h.id)));

  // 1. Quitados
  for (const original of originales) {
    if (!idsFormulario.has(Number(original.id))) pasos.push({ accion: 'eliminar', id: Number(original.id) });
  }

  // Día que tiene cada horario que sigue existiendo, a medida que se van aplicando los pasos
  const actual = new Map(originales.filter((o) => idsFormulario.has(Number(o.id))).map((o) => [Number(o.id), o.dia_semana]));
  const existentes = formulario.filter((h) => h.id);
  const cambianDeDia = existentes.filter((h) => actual.has(Number(h.id)) && actual.get(Number(h.id)) !== h.dia_semana);
  const mismoDia = existentes.filter((h) => !cambianDeDia.includes(h));

  // 2. Sin cambio de día (solo hora, detalle...)
  for (const horario of mismoDia) pasos.push({ accion: 'actualizar', id: Number(horario.id), horario });

  // 3. Con cambio de día
  const pendientes = [...cambianDeDia];
  while (pendientes.length > 0) {
    const ocupadoPorOtro = (dia, id) => [...actual.entries()].some(([otroId, otroDia]) => otroId !== id && otroDia === dia);
    const indice = pendientes.findIndex((h) => !ocupadoPorOtro(h.dia_semana, Number(h.id)));

    if (indice >= 0) {
      const [horario] = pendientes.splice(indice, 1);
      pasos.push({ accion: 'actualizar', id: Number(horario.id), horario });
      actual.set(Number(horario.id), horario.dia_semana);
      continue;
    }

    // Intercambio circular: se estaciona el primero en un día libre para romper el ciclo.
    const ocupados = new Set(actual.values());
    const libre = DIAS_HORARIO.find((dia) => !ocupados.has(dia));
    if (!libre) throw new Error('No hay un día libre para reordenar los horarios de este programa.');
    const horario = pendientes[0];
    pasos.push({ accion: 'mover', id: Number(horario.id), dia_semana: libre });
    actual.set(Number(horario.id), libre);
  }

  // 4. Nuevos
  for (const horario of formulario.filter((h) => !h.id)) pasos.push({ accion: 'crear', horario });

  return pasos;
}
