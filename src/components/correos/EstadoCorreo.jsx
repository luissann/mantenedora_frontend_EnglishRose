const ESTADOS_CORREO = {
  BORRADOR: { label: 'Borrador', className: 'bg-slate-100 text-slate-700' },
  PROGRAMADA: { label: 'Programada', className: 'bg-violet-100 text-violet-800' },
  ENVIANDO: { label: 'Enviando', className: 'bg-blue-100 text-blue-800' },
  COMPLETADO: { label: 'Enviado', className: 'bg-green-100 text-green-800' },
  CANCELADO: { label: 'Cancelado', className: 'bg-red-100 text-red-800' },
};

const ESTADOS_ENVIO = {
  PENDIENTE: { label: 'En cola', className: 'bg-yellow-100 text-yellow-800' },
  ENVIANDO: { label: 'Enviando', className: 'bg-blue-100 text-blue-800' },
  ENVIADO: { label: 'Enviado', className: 'bg-green-100 text-green-800' },
  FALLIDO: { label: 'Fallido', className: 'bg-red-100 text-red-800' },
  OMITIDO: { label: 'Omitido', className: 'bg-slate-100 text-slate-600' },
};

const Pastilla = ({ config, estado }) => {
  const c = config[estado] || { label: estado, className: 'bg-slate-100 text-slate-700' };
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${c.className}`}>{c.label}</span>;
};

export const EstadoCorreo = ({ estado }) => <Pastilla config={ESTADOS_CORREO} estado={estado} />;
export const EstadoEnvio = ({ estado }) => <Pastilla config={ESTADOS_ENVIO} estado={estado} />;

export const DESTINATARIOS_LABEL = {
  ACTIVOS: 'Estudiantes activos',
  TODOS: 'Todos los estudiantes',
  SELECCION: 'Estudiantes elegidos',
};

/** Aviso de la confirmación: un borrador no deja huella; un correo enviado se lleva su registro de envíos. */
export function mensajeEliminar(correo) {
  if (!correo) return '';
  if (correo.estado === 'BORRADOR') return 'El borrador se eliminará definitivamente.';
  return 'Se eliminará el correo y el registro de a quién se le envió. Lo que ya llegó a las bandejas de los estudiantes no se puede recuperar. Esto no se puede deshacer.';
}
