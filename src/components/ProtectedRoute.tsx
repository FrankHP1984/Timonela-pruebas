import { ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { FullPageSpinner } from '@/components/ui/loading-spinner'
import { useAuthGuard } from '@/hooks/useAuthGuard'

type ProtectedRouteProps = {
  children: ReactNode
  requiredRole?: 'superadmin' | 'student' | 'admin'
  requireVerified?: boolean
  checkProfile?: boolean
  checkAdditionalForm?: boolean
}

/**
 * Componente para proteger rutas que requieren autenticación
 * Opcionalmente puede requerir un rol específico, verificación de email y perfil completo
 */
export function ProtectedRoute({ 
  children, 
  requiredRole, 
  requireVerified = true,
  checkProfile = false,
  checkAdditionalForm = true
}: ProtectedRouteProps) {
  const { isLoading, error, canAccess } = useAuthGuard({
    requiredRole,
    requireVerified,
    checkProfile,
    checkAdditionalForm
  })
  const [redirectPath, setRedirectPath] = useState<string | null>(null)

  useEffect(() => {
    // Si está cargando, no hacer nada todavía
    if (isLoading) return
    
    // Determinar la ruta de redirección basada en el error
    if (error === 'Usuario no autenticado') {
      setRedirectPath(ROUTES.AUTH.LOGIN)
    } else if (error === 'Email no verificado') {
      setRedirectPath(ROUTES.AUTH.VERIFY_EMAIL)    } else if (error === 'Perfil no completado' || 
               error === 'Perfil de estudiante no completado' || 
               error === 'Perfil de superadministrador no completado' || 
               error === 'Perfil de administrador no completado') {
      setRedirectPath(ROUTES.PROFILE.COMPLETE)
    } else if (error === 'Formulario adicional no completado') {
      setRedirectPath(ROUTES.PROFILE.ADDITIONAL_FORMS)
    } else if (error === 'Rol no autorizado') {
      setRedirectPath(ROUTES.ERROR.INVALID_ROLE)
    } else {
      // Si no hay errores específicos, limpiar la redirección
      setRedirectPath(null)
    }
  }, [isLoading, error]) // Solo dependemos de isLoading y error

  // Si está cargando, mostrar el spinner
  if (isLoading) {
    return <FullPageSpinner text="Verificando acceso..." />
  }

  // Si hay una ruta de redirección, navegar a ella
  if (redirectPath) {
    return <Navigate to={redirectPath} replace />
  }

  // Si no tiene acceso por cualquier otro motivo, no mostrar el contenido
  if (!canAccess) {
    return null
  }

  // Si pasa todas las verificaciones, mostrar el contenido
  return <>{children}</>
}