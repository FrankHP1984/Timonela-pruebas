import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'

export default function AdminDashboardPage() {
  const { profile, user, adminProfile, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Tarjeta de Perfil */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Mi Perfil</h3>
          </div>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-muted-foreground">Nombre:</span>
              <p className="mt-1">{profile?.name} {profile?.last_name}</p>
            </div>              <div>
              <span className="text-sm font-medium text-muted-foreground">Usuario:</span>
              <p className="mt-1">{adminProfile?.username}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Último acceso:</span>
              <p className="mt-1">{user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Tarjeta de Estudiantes */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Mis Estudiantes</h3>
            <p className="text-sm text-muted-foreground">Gestiona tus estudiantes asignados</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.ADMIN_STUDENTS}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Gestionar Estudiantes
            </Link>
          </div>
        </div>

        {/* Tarjeta de Aulas */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Gestión de Aulas</h3>
            <p className="text-sm text-muted-foreground">Administra las aulas de tu centro</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.ADMIN_CLASSROOMS}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Gestionar Aulas
            </Link>
          </div>
        </div>

        {/* Tarjeta de Estadísticas */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Estadísticas del Centro</h3>
            <p className="text-sm text-muted-foreground">Visualiza las métricas de tu centro</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.ADMIN_STATISTICS}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Ver Estadísticas
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}