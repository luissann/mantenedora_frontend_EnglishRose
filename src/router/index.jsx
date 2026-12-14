import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import AppLayout from '../components/layout/AppLayout';
import Login from '../pages/Login';
import ErrorPage from '../pages/ErrorPage';

const Dashboard = lazy(() => import('../pages/Dashboard'));
const NotFound = lazy(() => import('../pages/NotFound'));
const Configuracion = lazy(() => import('../pages/Configuracion'));
const Notificaciones = lazy(() => import('../pages/Notificaciones'));
const Perfil = lazy(() => import('../pages/Perfil'));

// Alumnos
const AlumnosIndexPage = lazy(() => import('../pages/Alumnos'));
const AlumnoNuevoPage = lazy(() => import('../pages/Alumnos/AlumnoNuevo'));
const AlumnoPerfilPage = lazy(() => import('../pages/Alumnos/AlumnoPerfil'));
const AlumnoEditarPage = lazy(() => import('../pages/Alumnos/AlumnoEditar'));

// Programas
const ProgramasIndexPage = lazy(() => import('../pages/Programas'));
const ProgramaNuevoPage = lazy(() => import('../pages/Programas/ProgramaNuevo'));
const ProgramaEditarPage = lazy(() => import('../pages/Programas/ProgramaEditar'));

// Editar web (contenido de la landing pública)
const EditarWebPage = lazy(() => import('../pages/EditarWeb'));

// Testimonios (moderación de lo que se envía desde la landing)
const TestimoniosIndexPage = lazy(() => import('../pages/Testimonios'));
// Mensajes (bandeja del formulario de Contacto de la landing)
const MensajesIndexPage = lazy(() => import('../pages/Mensajes'));

// Correos masivos
const CorreosIndexPage = lazy(() => import('../pages/Correos'));
const CorreoNuevoPage = lazy(() => import('../pages/Correos/CorreoEditor'));
const CorreoPaginaPage = lazy(() => import('../pages/Correos/CorreoPagina'));
// Campañas (WhatsApp y/o correo)
const CampanasIndexPage = lazy(() => import('../pages/Campanas'));
const CampanaNuevaPage = lazy(() => import('../pages/Campanas/CampanaEditor'));
const CampanaPaginaPage = lazy(() => import('../pages/Campanas/CampanaPagina'));

// Pagos
const PagosIndexPage = lazy(() => import('../pages/Pagos'));
const PagoNuevoPage = lazy(() => import('../pages/Pagos/PagoNuevo'));
const PagoEditarPage = lazy(() => import('../pages/Pagos/PagoEditar'));

// Horarios
const HorariosIndexPage = lazy(() => import('../pages/Horarios'));
const HorarioNuevoPage = lazy(() => import('../pages/Horarios/HorarioNuevo'));
const HorarioEditarPage = lazy(() => import('../pages/Horarios/HorarioEditar'));
const HorarioSemanalPage = lazy(() => import('../pages/Horarios/HorarioSemanal'));
const HorarioDiaPage = lazy(() => import('../pages/Horarios/HorarioDia'));

// Profesores
const ProfesoresIndexPage = lazy(() => import('../pages/Profesores'));
const ProfesorNuevoPage = lazy(() => import('../pages/Profesores/ProfesorNuevo'));
const ProfesorPerfilPage = lazy(() => import('../pages/Profesores/ProfesorPerfil'));
const ProfesorEditarPage = lazy(() => import('../pages/Profesores/ProfesorEditar'));

// Boletas
const BoletasIndexPage = lazy(() => import('../pages/Boletas'));

// Pagos a Profesores
const PagosProfesoresIndexPage = lazy(() => import('../pages/PagosProfesores'));

// Usuarios
const UsuariosIndexPage = lazy(() => import('../pages/Usuarios'));
const UsuarioNuevoPage = lazy(() => import('../pages/Usuarios/UsuarioNuevo'));
const UsuarioPerfilPage = lazy(() => import('../pages/Usuarios/UsuarioPerfil'));
const UsuarioEditarPage = lazy(() => import('../pages/Usuarios/UsuarioEditar'));

function PrivateRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <PrivateRoute>
        <AppLayout />
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <Dashboard /> },

      // Alumnos
      { path: 'alumnos', element: <AlumnosIndexPage /> },
      { path: 'alumnos/nuevo', element: <AlumnoNuevoPage /> },
      { path: 'alumnos/:id', element: <AlumnoPerfilPage /> },
      { path: 'alumnos/:id/editar', element: <AlumnoEditarPage /> },

      // Programas — requeridos por el flujo de Alumnos (Programa/AlumnoPrograma)
      { path: 'programas', element: <ProgramasIndexPage /> },
      { path: 'programas/nuevo', element: <ProgramaNuevoPage /> },
      { path: 'programas/:id/editar', element: <ProgramaEditarPage /> },

      // Editar web
      { path: 'editar-web', element: <EditarWebPage /> },
      { path: 'editar-web/:seccion', element: <EditarWebPage /> },

      // Testimonios
      { path: 'testimonios', element: <TestimoniosIndexPage /> },

      // Mensajes
      { path: 'mensajes', element: <MensajesIndexPage /> },

      // Correos
      { path: 'correos', element: <CorreosIndexPage /> },
      { path: 'correos/nuevo', element: <CorreoNuevoPage /> },
      { path: 'correos/:id', element: <CorreoPaginaPage /> },

      // Campañas (WhatsApp y/o correo)
      { path: 'campanas', element: <CampanasIndexPage /> },
      { path: 'campanas/nueva', element: <CampanaNuevaPage /> },
      { path: 'campanas/:id', element: <CampanaPaginaPage /> },

      // Pagos — se deja accesible solo el flujo de registrar/editar pago desde
      // el perfil de un Alumno; el listado independiente queda bloqueado.
      { path: 'pagos', element: <Navigate to="/dashboard" replace /> },
      { path: 'pagos/nuevo', element: <PagoNuevoPage /> },
      { path: 'pagos/:id/editar', element: <PagoEditarPage /> },

      // Horarios
      { path: 'horarios', element: <HorariosIndexPage /> },
      { path: 'horarios/nuevo', element: <HorarioNuevoPage /> },
      { path: 'horarios/semana', element: <HorarioSemanalPage /> },
      { path: 'horarios/dia', element: <HorarioDiaPage /> },
      { path: 'horarios/:id/editar', element: <HorarioEditarPage /> },

      // Profesores
      { path: 'profesores', element: <ProfesoresIndexPage /> },
      { path: 'profesores/nuevo', element: <ProfesorNuevoPage /> },
      { path: 'profesores/:id', element: <ProfesorPerfilPage /> },
      { path: 'profesores/:id/editar', element: <ProfesorEditarPage /> },

      // Boletas — módulo desarrollado pero fuera de la 1ra etapa (ver Sidebar.jsx)
      { path: 'boletas', element: <Navigate to="/dashboard" replace /> },

      // Pagos a Profesores — ídem
      { path: 'pagos-profesores', element: <Navigate to="/dashboard" replace /> },

      // Usuarios
      { path: 'usuarios', element: <UsuariosIndexPage /> },
      { path: 'usuarios/nuevo', element: <UsuarioNuevoPage /> },
      { path: 'usuarios/:id', element: <UsuarioPerfilPage /> },
      { path: 'usuarios/:id/editar', element: <UsuarioEditarPage /> },

      // Other pages
      { path: 'configuracion', element: <Configuracion /> },
      { path: 'notificaciones', element: <Notificaciones /> },
      { path: 'perfil', element: <Perfil /> },

      { path: '404', element: <NotFound /> },
      { path: '*', element: <Navigate to="/404" replace /> },
    ],
  },
  {
    path: '/login',
    element: <Login />,
    errorElement: <ErrorPage />,
  },
]);

export default router;
