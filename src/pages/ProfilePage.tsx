import { ProfileDisplay } from '@/components/ProfileDisplay'
import { useAuth } from '@/contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export default function ProfilePage() {
  const { user, isLoading } = useAuth()

  // Si está cargando, mostrar un indicador de carga
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  // Si no hay usuario autenticado, redirigir al inicio de sesión
  if (!user) {
    return <Navigate to="/login" />
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <ProfileDisplay />
    </div>
  )
}