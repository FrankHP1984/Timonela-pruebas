import { useAuth } from '@/contexts/AuthContext'
import { useEmailVerification } from './useEmailVerification'
import { useEffect, useState } from 'react'

interface AuthGuardConfig {
  requireVerified?: boolean
  checkProfile?: boolean
  checkAdditionalForm?: boolean
  requiredRole?: 'superadmin' | 'student' | 'admin'
}

interface GuardResult {
  isLoading: boolean
  error: string | null
  canAccess: boolean
}

export function useAuthGuard(config: AuthGuardConfig = {}): GuardResult {
  const { user, profile, studentProfile, adminProfile, superadminProfile, isLoading, isAdditionalFormComplete } = useAuth()
  const { isVerified, isChecking } = useEmailVerification()
  const [guardResult, setGuardResult] = useState<GuardResult>({ 
    isLoading: true, 
    error: null, 
    canAccess: false 
  })

  const { requireVerified = true, checkProfile = false, checkAdditionalForm = true, requiredRole } = config

  useEffect(() => {
    if (isLoading) {
      setGuardResult({ isLoading: true, error: null, canAccess: false })
      return
    }
    async function checkAccess() {
      // Si está cargando la verificación de email
      if (requireVerified && isChecking) {
        setGuardResult({ isLoading: true, error: null, canAccess: false })
        return
      }

      // Si no hay usuario autenticado
      if (!user) {
        setGuardResult({ isLoading: false, error: 'Usuario no autenticado', canAccess: false })
        return
      }

      // Si se requiere verificación de email y no está verificado
      if (requireVerified && !isVerified) {
        setGuardResult({ 
          isLoading: false, 
          error: 'Email no verificado', 
          canAccess: false 
        })
        return
      }

      // Si se requiere perfil y no existe
      if (checkProfile && !profile) {
        console.log('No profile found for user:', user.id)

        setGuardResult({ 
          isLoading: false, 
          error: 'Perfil no completado', 
          canAccess: false 
        })
        return
      }

      // Si se requiere un rol específico
      if (requiredRole) {
        
        // Si el usuario no tiene el rol requerido
        if (!profile?.role || profile.role !== requiredRole) {
          console.log('User role does not match required role:', profile?.role, requiredRole)
          setGuardResult({ 
            isLoading: false, 
            error: 'Rol no autorizado', 
            canAccess: false 
          })
          return
        }        // Verificar perfiles específicos según el rol
        switch (requiredRole) {
          case 'student':
            if (!studentProfile) {
              console.log('studen profile did not found for user:', user.id)
              setGuardResult({ 
                isLoading: false, 
                error: 'Perfil de estudiante no completado', 
                canAccess: false 
              })
              return
            }
            break;
          case 'superadmin':
            if (!superadminProfile) {
              console.log('superadmin profile did not found for user:', user.id)

              setGuardResult({ 
                isLoading: false, 
                error: 'Perfil de superadministrador no completado', 
                canAccess: false 
              })
              return
            }
            break;
          case 'admin':
            if (!adminProfile) {
              console.log('admin profile did not found for user:', user.id)

              setGuardResult({ 
                isLoading: false, 
                error: 'Perfil de administrador no completado', 
                canAccess: false 
              })
              return
            }
            break;
        }
      }

      // Si se requiere formulario adicional y es estudiante
      if (checkAdditionalForm && profile?.role === 'student') {
        // Si isAdditionalFormComplete es null, estamos cargando
        if (isAdditionalFormComplete === null) {
          setGuardResult({ isLoading: true, error: null, canAccess: false })
          return
        }
        
        // Si el formulario adicional no está completo
        if (!isAdditionalFormComplete) {
          setGuardResult({ 
            isLoading: false, 
            error: 'Formulario adicional no completado', 
            canAccess: false 
          })
          return
        }
      }

      // Si pasa todas las verificaciones
      setGuardResult({ isLoading: false, error: null, canAccess: true })
    }

    checkAccess()
  }, [user, profile, studentProfile, adminProfile, superadminProfile, requiredRole, requireVerified, checkProfile, checkAdditionalForm, isVerified, isChecking, isLoading, isAdditionalFormComplete])

  return guardResult
}