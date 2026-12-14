import { useEffect, useState } from 'react';
import {
  LayoutDashboard, GraduationCap, Layers, Clock, Users, Settings, LogOut, X, UserCog, MessageSquareQuote,
  PenLine, Inbox, Mail, Megaphone, ChevronDown, BookOpen, MessagesSquare, SlidersHorizontal,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { useResumenTestimonios } from '../../hooks/useTestimonios';
import { useResumenMensajes } from '../../hooks/useMensajes';

// Menú agrupado: los grupos se abren y se cierran con un clic (sirve igual en celular y en computador).
// El grupo donde estás parado se abre solo. Cuando un grupo está cerrado, muestra la suma de los avisos
// de lo que tiene adentro (mensajes sin leer, testimonios por revisar) para que no se pierdan.
//
// Primera etapa: Pagos, Boletas y Pagos a Profesores siguen desarrollados pero ocultos y bloqueados
// (ver router/index.jsx). El módulo standalone de WhatsApp se eliminó: la programación de mensajes
// se administra desde el perfil de cada Alumno.
const MENU = [
  { to: '/dashboard', label: 'Panel Principal', icon: LayoutDashboard },
  {
    id: 'clases', label: 'Clases', icon: BookOpen,
    children: [
      { to: '/alumnos', label: 'Estudiantes', icon: GraduationCap },
      { to: '/programas', label: 'Programas', icon: Layers },
      { to: '/profesores', label: 'Profesores', icon: UserCog },
      { to: '/horarios', label: 'Horarios', icon: Clock },
    ],
  },
  {
    id: 'comunicacion', label: 'Comunicación', icon: MessagesSquare,
    children: [
      { to: '/mensajes', label: 'Mensajes', icon: Inbox, badge: 'mensajes' },
      { to: '/correos', label: 'Correos', icon: Mail },
      { to: '/campanas', label: 'Campañas', icon: Megaphone },
      { to: '/testimonios', label: 'Testimonios', icon: MessageSquareQuote, badge: 'testimonios' },
    ],
  },
  { to: '/editar-web', label: 'Web', icon: PenLine },
  {
    id: 'configuracion', label: 'Configuración', icon: Settings,
    children: [
      { to: '/usuarios', label: 'Usuarios', icon: Users },
      { to: '/configuracion', label: 'Mi configuración', icon: SlidersHorizontal },
    ],
  },
];

const enRuta = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);
const grupoActivo = (pathname, grupo) => grupo.children.some((h) => enRuta(pathname, h.to));

function Insignia({ cantidad, etiqueta, className = '' }) {
  if (!cantidad) return null;
  return (
    <span className={`inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-rose px-2 py-0.5 text-xs font-semibold text-white ${className}`} aria-label={etiqueta}>
      {cantidad}
    </span>
  );
}

const claseEnlace = (isActive, hijo = false) =>
  `flex items-center gap-3 rounded-3xl text-sm font-medium transition ${hijo ? 'px-4 py-2.5' : 'px-4 py-3'} ${
    isActive ? 'bg-rose-light text-rose' : 'text-text-secondary hover:bg-rose-light/70'
  }`;

function SidebarContent({ logout, onNavigate }) {
  const { pathname } = useLocation();
  // Avisos: testimonios por revisar y mensajes de contacto sin leer.
  const { data: resumenTestimonios } = useResumenTestimonios();
  const { data: resumenMensajes } = useResumenMensajes();
  const avisos = {
    testimonios: resumenTestimonios?.data?.pendientes || 0,
    mensajes: resumenMensajes?.data?.nuevos || 0,
  };
  const etiquetaAviso = { testimonios: 'testimonios por revisar', mensajes: 'mensajes sin leer' };

  // Grupos abiertos: el de la página actual arranca abierto, y se abre solo si navegas hacia uno.
  const [abiertos, setAbiertos] = useState(() => MENU.filter((g) => g.children && grupoActivo(pathname, g)).map((g) => g.id));
  useEffect(() => {
    const activo = MENU.find((g) => g.children && grupoActivo(pathname, g));
    if (activo) setAbiertos((prev) => (prev.includes(activo.id) ? prev : [...prev, activo.id]));
  }, [pathname]);
  const alternar = (id) => setAbiertos((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <>
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-rose-light text-rose text-2xl font-playfair">SR</div>
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-text-secondary">Sofi Rose</p>
          <p className="text-base font-playfair text-text-primary">Academy</p>
        </div>
      </div>

      <nav className="space-y-1" aria-label="Menú principal">
        {MENU.map((item) => {
          const Icono = item.icon;
          if (!item.children) {
            return (
              <NavLink key={item.to} to={item.to} onClick={onNavigate} className={({ isActive }) => claseEnlace(isActive)}>
                <Icono className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          }

          const abierto = abiertos.includes(item.id);
          const activo = grupoActivo(pathname, item);
          const total = item.children.reduce((suma, h) => suma + (h.badge ? avisos[h.badge] : 0), 0);
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() => alternar(item.id)}
                aria-expanded={abierto}
                aria-controls={`menu-${item.id}`}
                className={`flex w-full items-center gap-3 rounded-3xl px-4 py-3 text-left text-sm font-medium transition ${
                  activo && !abierto ? 'bg-rose-light text-rose' : 'text-text-secondary hover:bg-rose-light/70'
                }`}
              >
                <Icono className="h-5 w-5" />
                <span>{item.label}</span>
                <span className="ml-auto flex items-center gap-2">
                  {!abierto && <Insignia cantidad={total} etiqueta={`${total} avisos pendientes en ${item.label}`} />}
                  <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden="true" />
                </span>
              </button>

              {abierto && (
                <div id={`menu-${item.id}`} className="mb-1 ml-5 mt-1 space-y-1 border-l border-border pl-2">
                  {item.children.map(({ to, label, icon: IconoHijo, badge }) => (
                    <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => claseEnlace(isActive, true)}>
                      <IconoHijo className="h-4 w-4" />
                      <span>{label}</span>
                      {badge && <Insignia className="ml-auto" cantidad={avisos[badge]} etiqueta={`${avisos[badge]} ${etiquetaAviso[badge]}`} />}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="mt-auto px-2 pt-6">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-3xl border border-border px-4 py-3 text-sm text-text-secondary transition hover:bg-rose-light"
        >
          <LogOut className="h-5 w-5" />
          Cerrar sesión
        </button>
      </div>
    </>
  );
}

export function Sidebar({ isOpen = false, onClose }) {
  const logout = useAuthStore((state) => state.logout);

  return (
    <>
      {/* Sidebar fija en desktop */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[220px] shrink-0 flex-col overflow-y-auto border-r border-border bg-white px-4 py-6 lg:flex">
        <SidebarContent logout={logout} />
      </aside>

      {/* Drawer en mobile/tablet */}
      <div className={`fixed inset-0 z-50 lg:hidden ${isOpen ? '' : 'pointer-events-none'}`}>
        <div
          className={`absolute inset-0 bg-black/40 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={onClose}
          aria-hidden="true"
        />
        <aside
          className={`absolute left-0 top-0 flex h-screen w-[260px] flex-col overflow-y-auto bg-white px-4 py-6 shadow-2xl transition-transform duration-200 ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="mb-4 self-end rounded-full p-2 text-text-secondary hover:bg-rose-light/70"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
          <SidebarContent logout={logout} onNavigate={onClose} />
        </aside>
      </div>
    </>
  );
}

export default Sidebar;
