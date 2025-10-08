import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '@/contexts/AuthContext'

import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { FormContainer } from '@/components/ui/form-container'
import { useFormState } from '@/hooks/useFormState'
import { useAuthNavigation } from '@/hooks/useAuthNavigation'
import { useEmailVerification } from '@/hooks/useEmailVerification'

const loginFormSchema = z.object({
  email: z.string().email({
    message: 'Por favor ingresa un correo electrónico válido',
  }),
  contrasena: z.string().min(1, {
    message: 'La contraseña es requerida',
  }),
})

type LoginFormValues = z.infer<typeof loginFormSchema>

export function LoginForm() {
  const { signIn } = useAuth()
  const { navigateByRole } = useAuthNavigation()
  const { handleResendEmail, isResending, resendSuccess, resendError, timeRemaining } = useEmailVerification()
  const formState = useFormState()

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      contrasena: '',
    },
  })

  // Verificar parámetros de URL para mensajes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('verified') === 'true') {
      formState.handleSuccess()
    }
  }, [])

  async function onSubmit(data: LoginFormValues) {
    formState.startSubmitting()

    try {
      const { error } = await signIn(data.email, data.contrasena)

      if (error) {
        if (error.message === 'Email not confirmed' || ('code' in error && error.code === 'email_not_confirmed')) {
          formState.handleError(new Error('email_not_verified'))
          return
        }
        throw error
      }

      formState.handleSuccess()
      navigateByRole()
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  const footerContent = (
    <div className="flex flex-col space-y-2 w-full">
      <p className="text-sm text-white text-center font-roboto">
        ¿No tienes una cuenta? <a href="/register" className="text-white hover:underline">Regístrate</a>
      </p>
    </div>
  )

  return (
    <FormContainer
      title="¡Bienvenido grumete!"
      error={formState.error === 'email_not_verified' ? 'El correo electrónico no está verificado' : formState.error}
      success={formState.success}
      successMessage="Inicio de sesión exitoso"
      footer={footerContent}
      className="w-full max-w-sm border-none shadow-none bg-transparent"
      errorAction={
        formState.error === 'email_not_verified' && (
          <div className="space-y-2">
            <p className="text-sm text-center text-muted-foreground">
              Revisa tu bandeja de entrada o solicita un nuevo enlace de verificación.
            </p>
            <Button
              variant={"primary"}
              onClick={() => handleResendEmail(form.getValues('email'))}
              disabled={isResending || timeRemaining > 0}
              className="w-full"
            >
              {isResending
                ? "Enviando..."
                : timeRemaining > 0
                  ? `Espera ${timeRemaining} segundos para reenviar`
                  : "Reenviar correo de verificación"
              }
            </Button>
            {resendSuccess && (
              <p className="text-sm text-green-600 text-center">
                Correo de verificación reenviado. Por favor revisa tu bandeja de entrada.
              </p>
            )}
            {resendError && (
              <p className="text-sm text-red-600 text-center">
                {resendError}
              </p>
            )}
          </div>
        )
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">Correo Electrónico</FormLabel>
                <FormControl>
                  <Input placeholder="correo@ejemplo.com" className="bg-white" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contrasena"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">Contraseña</FormLabel>
                <FormControl>
                  <Input type="password" placeholder='********' className="bg-white" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end space-y-2 w-full">
            <p className="text-sm text-white text-center">
              <a href="/forgot-password" className="text-white font-roboto underline hover:font-medium">He olvidado mi contraseña</a>
            </p>
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={formState.isLoading}>
            {formState.isLoading ? 'Iniciando sesión...' : 'Continuar'}
          </Button>
        </form>
      </Form>
    </FormContainer>
  )
}