import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthPageContainer } from '@/components/ui/auth-page-container'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useEmailVerification } from '@/hooks/useEmailVerification'

export default function EmailVerificationPage() {
  const navigate = useNavigate()
  const { handleResendEmail, isResending, resendSuccess, resendError, timeRemaining } = useEmailVerification()
  const email = localStorage.getItem('pendingVerificationEmail')

  useEffect(() => {
    if (!email) {
      navigate('/login')
    }
  }, [email, navigate])

  if (!email) return null

  return (
    <AuthPageContainer variant='standard'>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Verifica tu correo electrónico</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertDescription>
              <p className="mb-4">
                Hemos enviado un correo de verificación a <strong>{email}</strong>. 
                Por favor, revisa tu bandeja de entrada y haz clic en el enlace de 
                verificación para completar tu registro.
              </p>
              <Button
                variant="outline"
                onClick={() => handleResendEmail(email)}
                disabled={isResending || timeRemaining > 0}
                className="w-full"
              >
                {isResending
                  ? 'Enviando...'
                  : timeRemaining > 0
                  ? `Espera ${timeRemaining} segundos para reenviar`
                  : 'Reenviar correo de verificación'}
              </Button>
              
              {/* Mensaje de éxito */}
              {resendSuccess && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-sm text-green-700 text-center">
                    ✅ Correo de verificación enviado exitosamente. Por favor revisa tu bandeja de entrada.
                  </p>
                </div>
              )}
              
              {/* Mensaje de error */}
              {resendError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-700 text-center">
                    ❌ {resendError}
                  </p>
                </div>
              )}
            </AlertDescription>
          </Alert>
          
          <div className="flex flex-col space-y-2">
            <Button
              variant="ghost"
              onClick={() => navigate('/login')}
              className="w-full text-gray-600 hover:text-gray-800"
            >
              ← Volver al inicio de sesión
            </Button>
          </div>
        </CardContent>
      </Card>
    </AuthPageContainer>
  )
}