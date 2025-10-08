import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

export function useEmailVerification() {
  const [isVerified, setIsVerified] = useState<boolean>(false)
  const [isChecking, setIsChecking] = useState(true)
  const [isResending, setIsResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number>(0)
  const { user, isEmailVerified, resendConfirmationEmail } = useAuth()

  useEffect(() => {
    let mounted = true;

    if (user) {
      const checkEmailVerification = async () => {
        try {
          setIsChecking(true)
          const verified = await isEmailVerified()
          if (mounted) {
            setIsVerified(verified)
            
            // Si el email está verificado, limpiar localStorage
            if (verified) {
              localStorage.removeItem('pendingVerificationEmail')
            }
            
            setIsChecking(false)
          }
        } catch (error) {
          console.error('Error al verificar estado del email:', error)
          if (mounted) {
            setIsChecking(false)
          }
        }
      }
      
      checkEmailVerification()
    } else {
      setIsChecking(false)
      setIsVerified(false)
    }

    return () => {
      mounted = false
    }
  }, [user, isEmailVerified])

  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          const newTime = prev - 1
          // Limpiar mensaje de éxito cuando termine el tiempo de espera
          if (newTime === 0 && resendSuccess) {
            setResendSuccess(false)
          }
          return newTime
        })
      }, 1000)

      return () => clearInterval(timer)
    }
  }, [timeRemaining, resendSuccess])

  // Limpiar errores después de un tiempo
  useEffect(() => {
    if (resendError) {
      const timer = setTimeout(() => {
        setResendError(null)
      }, 10000) // Limpiar error después de 10 segundos

      return () => clearTimeout(timer)
    }
  }, [resendError])

  const handleResendEmail = async (email?: string) => {
    if (!email && !user?.email) {
      setResendError('No se encontró una dirección de correo válida')
      return
    }
    
    if (timeRemaining > 0) {
      setResendError(`Debes esperar ${timeRemaining} segundos antes de reenviar el correo`)
      return
    }
    
    setIsResending(true)
    setResendSuccess(false)
    setResendError(null)
    
    try {
      const { error } = await resendConfirmationEmail(email || user?.email || '')
      
      if (error) {
        // Manejar diferentes tipos de errores de Supabase
        if (error.message?.includes('Email rate limit exceeded')) {
          setResendError('Has alcanzado el límite de correos. Espera unos minutos antes de intentar de nuevo.')
          setTimeRemaining(300) // 5 minutos de espera por rate limit
        } else if (error.message?.includes('User not found')) {
          setResendError('No se encontró una cuenta con este correo electrónico.')
        } else if (error.message?.includes('Email not confirmed')) {
          setResendError('La dirección de correo electrónico aún no ha sido confirmada.')
        } else {
          setResendError(error.message || 'No se pudo reenviar el correo. Por favor intenta de nuevo.')
        }
        return
      }
      
      setResendSuccess(true)
      setTimeRemaining(60) // 60 segundos de espera antes de permitir reenviar
      
      // Limpiar mensaje de éxito después de 10 segundos
      setTimeout(() => {
        setResendSuccess(false)
      }, 10000)
      
    } catch (error: any) {
      console.error('Error al reenviar el correo:', error)
      setResendError('Error inesperado. Por favor intenta de nuevo más tarde.')
    } finally {
      setIsResending(false)
    }
  }

  return {
    isVerified,
    isChecking,
    isResending,
    resendSuccess,
    resendError,
    handleResendEmail,
    timeRemaining
  }
}