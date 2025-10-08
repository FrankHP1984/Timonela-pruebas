import { Outlet } from 'react-router-dom'
import { DashboardLayout } from '@/components/ui/dashboard-layout'
import { useLocation } from 'react-router-dom'

// Mapeo de rutas a títulos de página
const PAGE_TITLES: Record<string, string> = {
  '/dashboard/superadmin': 'Panel de Administración',
  '/dashboard/superadmin/users': 'Gestión de Usuarios',
  '/dashboard/superadmin/centers': 'Gestión de Centros',
  '/dashboard/superadmin/classrooms': 'Gestión de Aulas',
  '/dashboard/superadmin/classroom-users': 'Usuarios de Aulas',
  '/dashboard/superadmin/students': 'Gestión de Estudiantes',
  '/dashboard/superadmin/worlds': 'Gestión de Mundos',
  '/dashboard/superadmin/adventures': 'Gestión de Aventuras',
  '/dashboard/superadmin/challenges': 'Gestión de Desafíos',
  '/dashboard/superadmin/mechanic-types': 'Tipos de Mecánicas',
  '/dashboard/superadmin/questions': 'Gestión de Preguntas',
  '/dashboard/superadmin/multimedia': 'Recursos Multimedia',
  '/dashboard/superadmin/scenes': 'Gestión de Escenas',
  '/dashboard/superadmin/dialogues': 'Gestión de Diálogos',
  '/dashboard/superadmin/characters': 'Gestión de Personajes',
  '/dashboard/superadmin/timeline': 'Timeline',
  '/dashboard/superadmin/chatbox': 'Gestión de Chatbox',
  '/dashboard/admin': 'Panel de Administración',
  '/dashboard/admin/students': 'Gestión de Estudiantes',
  '/dashboard/admin/chatbox': 'Gestión de Chatbox',
  '/dashboard/student': 'Mi Panel',
  '/dashboard/student/ranking': 'Ranking',
}

export function DashboardShell() {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] || 'Dashboard'

  return (
    <DashboardLayout title={title}>
      <Outlet />
    </DashboardLayout>
  )
}
