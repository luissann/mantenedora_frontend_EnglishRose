export const DESTINATARIOS_LABEL = {
  ACTIVOS: 'Estudiantes activos',
  TODOS: 'Todos los estudiantes',
  SELECCION: 'Estudiantes elegidos',
};

export const CANAL_LABEL = { WHATSAPP: 'WhatsApp', CORREO: 'Correo' };

export const canalesDe = (c) => [c.canal_whatsapp && 'WHATSAPP', c.canal_correo && 'CORREO'].filter(Boolean);

export function mensajeEliminarCampana(campana) {
  if (!campana) return '';
  if (campana.estado === 'BORRADOR') return 'El borrador se eliminará definitivamente.';
  return 'Se eliminará la campaña y el registro de a quién se le envió. Los mensajes que ya llegaron no se pueden borrar de los teléfonos ni de las bandejas. Esto no se puede deshacer.';
}
