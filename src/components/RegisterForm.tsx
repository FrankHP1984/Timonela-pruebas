import { useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { FormContainer } from '@/components/ui/form-container'
import { useFormState } from '@/hooks/useFormState'
import { registerSchema, type RegisterFormValues } from '@/lib/form-schemas'

export function RegisterForm() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const formState = useFormState()
  
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      contrasena: '',
      confirmarContrasena: '',
      terminos: false,
    },
  })

  async function onSubmit(data: RegisterFormValues) {
    formState.startSubmitting()
    
    try {
      const { error } = await signUp(data.email, data.contrasena)
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
      localStorage.setItem('pendingVerificationEmail', data.email)

      navigate('/verify-email', { 
        state: { 
          email: data.email 
        } 
      })
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  const footerContent = (
    <div className="flex flex-col space-y-2 w-full">
      <p className="text-sm text-white text-center">
        ¿Ya tienes una cuenta? <a href="/login" className="text-white hover:underline">Inicia sesión</a>
      </p>
    </div>
  )

  return (
    <FormContainer
      title="Bienvenido a Timonela"
      subtitle="Regístrate para empezar a jugar"
      error={formState.error}
      footer={footerContent}
      className="bg-transparent  border-none shadow-none "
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
                  <Input type="password" placeholder="********" className="bg-white" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmarContrasena"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-white">Confirmar Contraseña</FormLabel>
                <FormControl>
                  <Input type="password" placeholder="********" className="bg-white" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="terminos"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <label className="text-sm font-normal leading-relaxed text-white">
                    Acepto los{' '}
                    <a 
                      href="/terminos-y-condiciones" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-white hover:underline font-bold"
                    >
                      términos y condiciones
                    </a>
                    {' '}y las{' '}
                    <a 
                      href="/politica-de-privacidad" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-white hover:underline font-bold"
                    >
                      políticas de privacidad
                    </a>
                  </label>
                </div>
              </FormItem>
            )}
          />
          <Button type="submit" variant="primary" className="w-full" disabled={formState.isLoading}>
            {formState.isLoading ? 'Creando cuenta...' : 'Continuar'}
          </Button>
        </form>
      </Form>
    </FormContainer>
  )
}