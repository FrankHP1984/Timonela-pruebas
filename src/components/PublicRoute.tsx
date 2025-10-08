import { ReactNode, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ROUTES } from '@/constants/routes'
import { FullPageSpinner } from '@/components/ui/loading-spinner'

type PublicRouteProps = {
  children: ReactNode
  restricted?: boolean
}

/**
 * Componente para rutas públicas
 * Si restricted=true, redirige a usuarios autenticados a su dashboard correspondiente
 */
export function PublicRoute({ children, restricted = false }: PublicRouteProps) {
  const { user, profile, studentProfile, isLoading, isAdditionalFormComplete } = useAuth()
  const [redirectPath, setRedirectPath] = useState<string | null>(null)

  // Usar useEffect para detectar cambios en el estado de autenticación
  useEffect(() => {
    // Si está cargando, no hacer nada todavía
    if (isLoading) return
    console.log('isLoading', isLoading)
    console.log('user', user)
    console.log('profile', profile)
    // Si el usuario está autenticado y la ruta es restringida
    if (user && restricted) {
      console.log('Verificando redirección para usuario autenticado')

      // Si no tiene perfil, redirigir a completar perfil
      if (!profile) {
        console.log('No tiene perfil, redirigiendo a completar perfil')
        setRedirectPath(ROUTES.PROFILE.COMPLETE)
        return
      }      // Redirigir según el rol
      switch (profile.role) {
        case 'student':
          // Si es estudiante y tiene perfil completo
          if (studentProfile) {
            // Check additional form status for students
            if (isAdditionalFormComplete === false) {
              console.log('Estudiante sin formulario adicional completo, redirigiendo a completar formulario adicional')
              setRedirectPath(ROUTES.PROFILE.ADDITIONAL_FORMS)
            } else {
              console.log('Estudiante con perfil completo, redirigiendo a dashboard')
              setRedirectPath(ROUTES.HOME.STUDENT)
            }
          } else {
            // Si es estudiante pero falta completar su perfil
            console.log('Estudiante sin perfil completo, redirigiendo a completar perfil')
            setRedirectPath(ROUTES.PROFILE.COMPLETE)
          }
          break

        case 'superadmin':
          setRedirectPath(ROUTES.DASHBOARD.SUPERADMIN)
          break

        case 'admin':
          setRedirectPath(ROUTES.DASHBOARD.ADMIN)
          break

        default:
          setRedirectPath(ROUTES.ERROR.INVALID_ROLE)
      }
    } else {
      // Si no es una ruta restringida o el usuario no está autenticado
      setRedirectPath(null)
    }

  }, [user, profile, studentProfile, isLoading, restricted, isAdditionalFormComplete])

  // Si está cargando, mostrar el spinner
  if (isLoading) {
    console.log('Cargando...')
    return <FullPageSpinner text="Cargando..." />
  }

  // Si hay una ruta de redirección, navegar a ella
  if (redirectPath) {
    console.log('Redirigiendo a:', redirectPath)
    return <Navigate to={redirectPath} replace />
  }

  // Si no hay redirección, mostrar el contenido
  return <>{children}</>
}