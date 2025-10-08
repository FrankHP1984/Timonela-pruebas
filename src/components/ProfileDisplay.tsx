import { useAuth } from '@/contexts/AuthContext'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, Mail, CheckCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export function ProfileDisplay() {
  const { user, profile, studentProfile, signOut, isEmailVerified, resendConfirmationEmail } = useAuth()
  const [isVerified, setIsVerified] = useState(false) // No asumimos que está verificado por defecto
  const [isChecking, setIsChecking] = useState(true)
  const [isResending, setIsResending] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)

  // Función para reenviar el correo de verificación
  const handleResendEmail = async () => {
    setIsResending(true)
    setResendSuccess(false)
    setResendError(null)
    
    try {
      const { error } = await resendConfirmationEmail(user?.email || '')
      
      if (error) {
        throw error
      }
      
      setResendSuccess(true)
    } catch (error: any) {
      console.error('Error al reenviar el correo:', error)
      setResendError(error.message || 'No se pudo reenviar el correo. Por favor intenta de nuevo.')
    } finally {
      setIsResending(false)
    }
  }

  // Verificar si el correo está confirmado
  useEffect(() => {
    if (user) {
      const checkEmailVerification = async () => {
        try {
          setIsChecking(true)
          const verified = await isEmailVerified()
          setIsVerified(verified)
        } catch (error) {
          console.error('Error al verificar estado del email:', error)
        } finally {
          setIsChecking(false)
        }
      }
      
      // Verificar inmediatamente
      checkEmailVerification()
      
      // Configurar un intervalo para verificar periódicamente
      const interval = setInterval(checkEmailVerification, 10000) // Verificar cada 10 segundos
      
      return () => clearInterval(interval) // Limpiar el intervalo al desmontar
    }
  }, [user, isEmailVerified])

  if (!user || !profile) {
    return null
  }
  
  // Mostrar indicador de carga mientras se verifica el estado del correo
  if (isChecking) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Verificando...</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-8">
          <p className="text-muted-foreground">Verificando estado de tu cuenta...</p>
        </CardContent>
      </Card>
    )
  }

  // Si el correo no está verificado, mostrar pantalla de verificación
  if (!isVerified && !isChecking) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Verificación de Correo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="bg-primary/10 p-3 rounded-full">
              <Mail className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Verifica tu correo electrónico</h3>
            <p className="text-muted-foreground">
              Hemos enviado un enlace de verificación a <strong>{user.email}</strong>. 
              Por favor, revisa tu bandeja de entrada y haz clic en el enlace para verificar tu cuenta.
            </p>
          </div>
          
          {resendSuccess && (
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle>¡Correo reenviado!</AlertTitle>
              <AlertDescription>
                Hemos enviado un nuevo enlace de verificación a tu correo electrónico.
              </AlertDescription>
            </Alert>
          )}
          
          {resendError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{resendError}</AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-2">
            <p className="text-sm text-center text-muted-foreground">
              ¿No recibiste el correo? Revisa tu carpeta de spam o solicita un nuevo enlace.
            </p>
            <Button 
              variant="outline" 
              className="w-full" 
              onClick={handleResendEmail}
              disabled={isResending}
            >
              {isResending ? "Reenviando..." : "Reenviar correo de verificación"}
            </Button>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={() => signOut()} variant="destructive" className="w-full">
            Cerrar Sesión
          </Button>
        </CardFooter>
      </Card>
    )
  }

  const handleSignOut = async () => {
    await signOut()
    // La redirección se manejará automáticamente por el contexto de autenticación
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl text-center">Mi Perfil</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-medium">Nombre:</h3>
          <p>{profile.name} {profile.last_name}</p>
        </div>
        <div>
          <h3 className="font-medium">Correo:</h3>
          <p>{user.email}</p>
        </div>
        <div>
          <h3 className="font-medium">Rol:</h3>
          <p className="capitalize">{profile.role}</p>
        </div>
        {studentProfile && (
          <div>
            <h3 className="font-medium">Nombre de usuario:</h3>
            <p>{studentProfile.username}</p>
          </div>
        )}
        <div>
          <h3 className="font-medium">Último inicio de sesión:</h3>
          <p>{user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'N/A'}</p>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSignOut} variant="destructive" className="w-full">
          Cerrar Sesión
        </Button>
      </CardFooter>
    </Card>
  )
}