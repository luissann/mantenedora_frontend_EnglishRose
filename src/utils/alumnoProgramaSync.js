// Reconciliación de AlumnoPrograma + Horarios al EDITAR el formulario de un
// Alumno existente (la creación usa /alumnos/completo, transaccional en el
// backend). Editar sigue sin endpoint transaccional "guardar todo de una",
// así que el frontend arma la secuencia de POST/PUT/DELETE necesaria
// comparando lo que había (programasOriginal) contra lo que quedó en el
// formulario (programasForm).
import {
  crearAlumnoPrograma,
  actualizarAlumnoPrograma,
  eliminarAlumnoPrograma,
} from '../api/alumnoProgramas';
import { crearHorario, actualizarHorario, eliminarHorario } from '../api/horarios';
import { DIA_ROTATIVO } from './constants';
import { planificarHorarios } from './planHorarios';

function buildAlumnoProgramaPayload(idAlumno, programa) {
  return {
    id_alumno: idAlumno,
    id_programa: Number(programa.id_programa),
    id_profesor: programa.id_profesor ? Number(programa.id_profesor) : null,
    frecuencia: Number(programa.frecuencia),
    valor_clase_clp: Number(programa.valor_clase_clp),
  };
}

function buildHorarioPayload(idAlumnoPrograma, horario) {
  // Un rotativo va siempre sin hora, aunque el formulario tuviera una cargada
  // de antes de que se eligiera ese día (el backend normaliza igual).
  const esRotativo = horario.dia_semana === DIA_ROTATIVO;
  return {
    id_alumno_programa: idAlumnoPrograma,
    dia_semana: horario.dia_semana,
    hora_inicio: esRotativo ? null : horario.hora_inicio,
    // OJO: sin hora_fin (undefined), NO null: el backend rechaza hora_fin: null con 422.
    hora_fin: esRotativo ? undefined : (horario.hora_fin || undefined),
    detalle: horario.detalle || null,
  };
}

/**
 * Reconcilia los AlumnoPrograma/Horarios de un alumno existente: crea los
 * nuevos, actualiza los que cambiaron y elimina los que ya no están.
 */
export async function sincronizarProgramasYHorarios(idAlumno, programasForm, programasOriginal = []) {
  const formIds = new Set(programasForm.filter((p) => p.id).map((p) => Number(p.id)));

  // Elimina programas (y sus horarios) que el usuario quitó del formulario.
  for (const original of programasOriginal) {
    if (!formIds.has(Number(original.id))) {
      for (const horario of original.horarios || []) {
        await eliminarHorario(horario.id);
      }
      await eliminarAlumnoPrograma(original.id);
    }
  }

  for (const programa of programasForm) {
    let idAlumnoPrograma;

    if (programa.id) {
      await actualizarAlumnoPrograma(programa.id, buildAlumnoProgramaPayload(idAlumno, programa));
      idAlumnoPrograma = Number(programa.id);
    } else {
      const res = await crearAlumnoPrograma(buildAlumnoProgramaPayload(idAlumno, programa));
      idAlumnoPrograma = res?.data?.id;
    }

    const original = programasOriginal.find((p) => Number(p.id) === Number(programa.id));

    // El orden importa: el backend no admite dos horarios el mismo día en un programa, así que los
    // cambios de día se aplican en un orden que nunca los deja chocar (ver utils/planHorarios.js).
    const pasos = planificarHorarios(original?.horarios || [], programa.horarios || []);
    for (const paso of pasos) {
      if (paso.accion === 'eliminar') await eliminarHorario(paso.id);
      else if (paso.accion === 'mover') await actualizarHorario(paso.id, { dia_semana: paso.dia_semana });
      else if (paso.accion === 'actualizar') await actualizarHorario(paso.id, buildHorarioPayload(idAlumnoPrograma, paso.horario));
      else if (paso.accion === 'crear') await crearHorario(buildHorarioPayload(idAlumnoPrograma, paso.horario));
    }
  }
}
