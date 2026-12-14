export const DESTINATARIOS_LABEL = {
  ACTIVOS: 'Estudiantes activos',
  TODOS: 'Todos los estudiantes',
  SELECCION: 'Estudiantes elegidos',
};

export const CANAL_LABEL = { WHATSAPP: 'WhatsApp', CORREO: 'Correo' };

export const REPETICION_LABEL = { SEMANAL: 'cada semana', QUINCENAL: 'cada 2 semanas', MENSUAL: 'cada mes' };

export const canalesDe = (c) => [c.canal_whatsapp && 'WHATSAPP', c.canal_correo && 'CORREO'].filter(Boolean);

export const seRepite = (c) => !!c?.repeticion && c.repeticion !== 'NO';

const ZONA = 'America/Santiago';

/** 'YYYY-MM-DD' de hoy en Chile. */
export const hoyEnChile = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());

/** "lunes, 21 de diciembre, 10:00" en hora de Chile, aunque el computador esté en otro país. */
export const fechaHoraChile = (instante) => (instante
  ? new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(instante))
  : '');

/** Una fecha suelta 'YYYY-MM-DD' escrita como día y mes. */
export const fechaCorta = (fecha) => (fecha
  ? new Intl.DateTimeFormat('es-CL', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${fecha}T00:00:00Z`))
  : '');

/** Lo que se copia al previsualizar o al usar de nuevo una campaña. */
export const contenidoDe = (c) => ({
  titulo: c.titulo,
  cuerpo_html: c.cuerpo_html,
  texto_whatsapp: c.texto_whatsapp,
  imagen: c.imagen,
  canal_whatsapp: !!c.canal_whatsapp,
  canal_correo: !!c.canal_correo,
  destinatarios: c.destinatarios,
  ids: c.seleccion ?? [],
});

export function mensajeEliminarCampana(campana) {
  if (!campana) return '';
  if (campana.estado === 'BORRADOR') return 'El borrador se eliminará definitivamente.';
  if (seRepite(campana)) return 'Dejará de enviarse y se eliminará. Los envíos que ya salieron quedan en la lista.';
  if (campana.estado === 'PROGRAMADA') return 'Se eliminará y no se enviará.';
  return 'Se eliminará la campaña y el registro de a quién se le envió. Los mensajes que ya llegaron no se pueden borrar de los teléfonos ni de las bandejas. Esto no se puede deshacer.';
}
