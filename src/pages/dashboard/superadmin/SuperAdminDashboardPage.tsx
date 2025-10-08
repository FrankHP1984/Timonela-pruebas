import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { SimpleOrphanedFilesCleanupModal } from '@/components/SimpleOrphanedFilesCleanupModal'
import { OrphanedFilesNotificationBadge } from '@/components/OrphanedFilesNotificationBadge'
import { OrphanedFilesProvider } from '@/contexts/OrphanedFilesContext'

export default function SuperAdminDashboardPage() {
  const { profile, user, superadminProfile, isLoading } = useAuth()
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <OrphanedFilesProvider refreshInterval={45000}>
      <div className="space-y-6">
      {/* Sección de Alertas/Notificaciones */}
      <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <Trash2 className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-orange-800">
                Estado del Storage
              </h3>
              <p className="text-sm text-orange-700">
                Monitoreo de archivos huérfanos en el sistema
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <OrphanedFilesNotificationBadge 
              refreshInterval={30000} 
              size="md"
              variant="warning"
              className="scale-110"
              onClick={() => setCleanupModalOpen(true)}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCleanupModalOpen(true)}
              className="border-orange-300 text-orange-700 hover:bg-orange-100"
            >
              Gestionar
            </Button>
          </div>
        </div>
      </div>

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
              <p className="mt-1">{superadminProfile?.username}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-muted-foreground">Último acceso:</span>
              <p className="mt-1">{user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Tarjeta de Usuarios */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Gestión de Usuarios</h3>
            <p className="text-sm text-muted-foreground">Administra los roles y permisos de los usuarios del sistema.</p>
          </div>            <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.SUPERADMIN_USER_MANAGEMENT}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Gestionar Usuarios
            </Link>
          </div>
        </div>

        {/* Tarjeta de Centros */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Gestión de Centros</h3>
            <p className="text-sm text-muted-foreground">Registra y administra centros educativos del sistema.</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.SUPERADMIN_CENTER_MANAGEMENT}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Gestionar Centros
            </Link>
          </div>
        </div>

        {/* Tarjeta de Aulas */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Gestión de Aulas</h3>
            <p className="text-sm text-muted-foreground">Registra y administra aulas de los centros educativos.</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.SUPERADMIN_CLASSROOM_MANAGEMENT}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Gestionar Aulas
            </Link>
          </div>
        </div>

        {/* Tarjeta de Estadísticas */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <h3 className="text-lg font-semibold">Estadísticas Globales</h3>
            <p className="text-sm text-muted-foreground">Visualiza las métricas del sistema</p>
          </div>
          <div className="mt-4">
            <Link
              to={ROUTES.DASHBOARD.SUPERADMIN_STATISTICS}
              className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              Ver Estadísticas
            </Link>
          </div>
        </div>

        {/* Tarjeta de Limpieza de Archivos */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col space-y-1.5 mb-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Limpieza de Storage</h3>
            </div>
            <p className="text-sm text-muted-foreground">Gestiona y elimina archivos huérfanos del sistema</p>
          </div>
          <div className="mt-4">
            <SimpleOrphanedFilesCleanupModal
              open={cleanupModalOpen}
              onOpenChange={setCleanupModalOpen}
              trigger={
                <Button className="inline-flex items-center px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 text-sm font-medium transition-colors">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Gestionar Archivos
                </Button>
              }
            />
          </div>
        </div>
      </div>
      </div>
    </OrphanedFilesProvider>
  )
}